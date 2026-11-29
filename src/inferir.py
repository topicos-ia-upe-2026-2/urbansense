"""Inferência do UrbanSense (YOLO26n ajustado) em imagem, pasta ou vídeo.

Exemplos:
    python src/inferir.py --source exemplos/imagens
    python src/inferir.py --source exemplos/imagens/Rain_teste.jpg --conf 0.4
    python src/inferir.py --source caminho/do/video.mp4

Pré-processamento: o Ultralytics redimensiona a entrada para --imgsz (1088, o mesmo
do treino) mantendo a proporção (letterbox) e normaliza os pixels para [0, 1].
Pós-processamento: o YOLO26 é NMS-free; as caixas abaixo de --conf são descartadas
e cada detecção vira uma linha "classe, confiança, caixa" e uma mensagem de retorno.
"""

import argparse
from collections import Counter
from pathlib import Path

from ultralytics import YOLO

RAIZ = Path(__file__).resolve().parents[1]
PESOS_PADRAO = RAIZ / "runs" / "potholes-yolo26n-v1" / "weights" / "best.pt"
NOMES_PT = {"pothole": "buraco", "manhole_cover": "tampa de bueiro"}


def mensagem_feedback(contagem: Counter) -> str:
    """Regra determinística que transforma as detecções na resposta ao usuário."""
    buracos = contagem.get("pothole", 0)
    if buracos:
        return f"{buracos} buraco(s) detectado(s). Ocorrência registrada."
    return "Nenhum buraco detectado."


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--source", required=True, help="Imagem, pasta de imagens ou vídeo.")
    parser.add_argument("--weights", default=str(PESOS_PADRAO), help="Arquivo de pesos .pt.")
    parser.add_argument("--conf", type=float, default=0.25, help="Confiança mínima (padrão 0.25).")
    parser.add_argument("--imgsz", type=int, default=1088, help="Tamanho de entrada (padrão 1088, igual ao treino).")
    parser.add_argument("--device", default="cpu", help="'cpu' ou índice da GPU, por exemplo 0.")
    parser.add_argument("--no-save", action="store_true", help="Não salva as imagens/vídeo anotados.")
    args = parser.parse_args()

    pesos = Path(args.weights)
    if not pesos.is_file():
        raise SystemExit(f"Pesos não encontrados: {pesos}. Veja a seção 'Obtenção dos pesos' no README.")

    model = YOLO(str(pesos))
    resultados = model.predict(
        source=args.source,
        imgsz=args.imgsz,
        conf=args.conf,
        device=args.device,
        save=not args.no_save,
        project=str(RAIZ / "runs" / "inferencia"),
        name="exemplos",
        exist_ok=True,
        stream=True,
        verbose=False,
    )

    total = Counter()
    pasta_saida = None
    for r in resultados:
        pasta_saida = r.save_dir
        contagem = Counter(r.names[int(c)] for c in r.boxes.cls)
        total.update(contagem)
        print(f"\n{Path(r.path).name}: {mensagem_feedback(contagem)}")
        for cls, conf, xyxy in zip(r.boxes.cls, r.boxes.conf, r.boxes.xyxy):
            nome = r.names[int(cls)]
            x1, y1, x2, y2 = (int(v) for v in xyxy)
            print(f"  - {NOMES_PT.get(nome, nome)}: {float(conf):.2f}  caixa=({x1}, {y1}, {x2}, {y2})")

    print(f"\nTotal: {dict(total) or 'nenhuma detecção'}")
    if pasta_saida and not args.no_save:
        print(f"Saídas anotadas em: {pasta_saida}")


if __name__ == "__main__":
    main()
