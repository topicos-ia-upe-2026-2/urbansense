# UrbanSense no Android

**Vídeo ao vivo** abre a câmera traseira e envia um quadro JPEG a cada dois segundos ao computador. O servidor executa o YOLO e devolve a contagem de buracos, as classes, as confianças e as coordenadas normalizadas das caixas. O app mostra a contagem e as confianças do último quadro e toca um sinal sempre que o resultado inclui um buraco. Se uma análise ainda estiver em andamento, o app pula o próximo disparo para evitar uma fila de quadros atrasados.

O servidor analisa as imagens em memória. O app remove o JPEG temporário depois da requisição. O modo de foto continua como demonstração ilustrativa.

## Rodar no celular com Expo Go

Use Node.js 22.13+ e Expo Go compatível com o SDK 58. O celular e o computador precisam estar na mesma rede Wi-Fi.

1. Em um terminal, na pasta `urbansense`, instale as dependências do Python e inicie o servidor de inferência.

   ```powershell
   python -m pip install -r requirements.txt
   python src/servir_app.py --host 0.0.0.0
   ```

2. Em outro terminal, ainda a partir de `urbansense`, inicie o Expo na rede local.

   ```powershell
   cd artifacts\app-urbansense
   npm.cmd install
   npm.cmd start -- --lan --go
   ```

3. No Expo Go, escaneie o QR code e selecione **Vídeo ao vivo → Iniciar monitoramento**. Permita o acesso à câmera.

Por padrão, o app conecta à porta `8000` no mesmo IP anunciado pelo Expo. Se a API estiver em outro IP ou porta, configure `EXPO_PUBLIC_INFERENCE_URL` antes de iniciar o Expo. Por exemplo, no PowerShell, execute `$env:EXPO_PUBLIC_INFERENCE_URL = 'http://192.168.1.10:8000'` com o endereço do seu computador. Ao testar no emulador com o Metro em `localhost`, use `http://10.0.2.2:8000` para alcançar a API na máquina anfitriã.

## Trocar o modelo

Edite [`runs/app-urbansense.ini`](../../runs/app-urbansense.ini) e reinicie `servir_app.py`. O valor de `modelo` é relativo a `urbansense/runs`.

```ini
[inferencia]
modelo=potholes-yolo26n-v1/weights/best.pt
classe_buraco=pothole
imgsz=1088
confianca=0.25
```

Se o novo modelo usar outro nome para a classe de buraco, ajuste `classe_buraco` para o nome gravado nos pesos. O servidor usa CPU por padrão e aceita `--device 0` quando o ambiente PyTorch tem uma GPU compatível.
