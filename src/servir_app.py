"""Recebe um quadro JPEG do UrbanSense e devolve as detecções do YOLO."""

import argparse
import configparser
import io
import json
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from PIL import Image, ImageOps
from ultralytics import YOLO

RUNS = Path(__file__).resolve().parents[1] / "runs"
CONFIG = RUNS / "app-urbansense.ini"
MAX_BYTES = 8 * 1024 * 1024
MAX_PIXELS = 24_000_000


class InferenceServer(ThreadingHTTPServer):
    def __init__(self, address: tuple[str, int], device: str):
        config = configparser.ConfigParser()
        with CONFIG.open(encoding="utf-8") as file:
            config.read_file(file)
        settings = config["inferencia"]
        weights = (RUNS / settings["modelo"]).resolve()
        if not weights.is_relative_to(RUNS.resolve()) or not weights.is_file():
            raise ValueError(f"Modelo inválido em {CONFIG}: {weights}")

        self.model_name = weights.relative_to(RUNS.resolve()).as_posix()
        self.model = YOLO(str(weights))
        self.pothole_class = settings["classe_buraco"]
        if self.pothole_class not in self.model.names.values():
            raise ValueError(f"Classe '{self.pothole_class}' ausente no modelo: {self.model.names}")

        self.options = {
            "imgsz": settings.getint("imgsz"),
            "conf": settings.getfloat("confianca"),
            "device": device,
            "verbose": False,
        }
        self.model_lock = threading.Lock()
        super().__init__(address, FrameHandler)

    def detect(self, frame: Image.Image) -> dict:
        result = self.model.predict(frame, **self.options)[0]
        detections = []
        for label, confidence, box in zip(
            result.boxes.cls.tolist(), result.boxes.conf.tolist(), result.boxes.xyxyn.tolist()
        ):
            detections.append({
                "label": result.names[int(label)],
                "confidence": confidence,
                "box": box,
            })
        return {
            "model": self.model_name,
            "potholeCount": sum(detection["label"] == self.pothole_class for detection in detections),
            "detections": detections,
        }


class FrameHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server: InferenceServer

    def setup(self) -> None:
        self.request.settimeout(10)
        super().setup()

    def respond(self, status: int, payload: dict) -> None:
        body = json.dumps(payload).encode("utf-8")
        try:
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            if status >= 400:
                self.send_header("Connection", "close")
            self.end_headers()
            self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def do_GET(self) -> None:
        if self.path == "/health":
            self.respond(200, {"model": self.server.model_name})
        else:
            self.respond(404, {"error": "Rota não encontrada."})

    def do_POST(self) -> None:
        if self.path != "/infer":
            self.respond(404, {"error": "Rota não encontrada."})
            return
        if self.headers.get_content_type() != "image/jpeg":
            self.respond(415, {"error": "Envie um quadro JPEG."})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if not 0 < length <= MAX_BYTES:
            self.respond(413, {"error": "O quadro precisa ter até 8 MiB."})
            return
        if not self.server.model_lock.acquire(blocking=False):
            self.respond(503, {"error": "Modelo ocupado. Tentando no próximo quadro."})
            return

        try:
            try:
                body = self.rfile.read(length)
                if len(body) != length:
                    raise ValueError("Quadro incompleto")
                with Image.open(io.BytesIO(body), formats=["JPEG"]) as source:
                    if source.width * source.height > MAX_PIXELS:
                        raise ValueError("Resolução muito alta")
                    frame = ImageOps.exif_transpose(source).convert("RGB")
            except (OSError, ValueError, Image.DecompressionBombError):
                self.respond(400, {"error": "O quadro JPEG é inválido ou grande demais."})
                return

            try:
                result = self.server.detect(frame)
            except Exception as error:
                self.log_error("Falha na inferência: %s", error)
                self.respond(500, {"error": "O modelo não conseguiu analisar o quadro."})
                return
            self.respond(200, result)
        finally:
            self.server.model_lock.release()


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1", help="Use 0.0.0.0 para atender o celular pela rede local.")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--device", default="cpu", help="'cpu' ou índice da GPU, como 0.")
    args = parser.parse_args()
    with InferenceServer((args.host, args.port), args.device) as server:
        print(f"UrbanSense em http://{args.host}:{args.port}, modelo {server.model_name}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
