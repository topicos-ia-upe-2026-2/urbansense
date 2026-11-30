# Urbansense — demonstração Expo

Aplicativo de uma única função para demonstrar o fluxo de inspeção visual de uma pista. A pessoa escolhe uma imagem da galeria ou tira uma foto, inicia a demonstração e vê a própria imagem com uma região destacada.

## Estado desta demonstração

O modelo YOLO em `.tflite` **não está incluído nem conectado**. Ao tocar em “Mostrar resultado”, o app espera brevemente e apresenta uma caixa ilustrativa fixa. A tela deixa claro que isso não é uma detecção real. O ponto de integração está na função `analyzePhoto` em `App.tsx`.

## O que o app faz

- Abre a câmera para capturar uma foto.
- Abre a galeria para escolher uma foto existente.
- Mostra uma resposta ilustrativa sobre a imagem selecionada, com contorno amarelo.
- Usa vibração tátil ao selecionar a imagem, iniciar e concluir a demonstração.
- Mantém a foto apenas na memória da tela enquanto o app está aberto.

Não há login, histórico, persistência, banco de dados, upload, chamadas de rede ou analytics.

## Executar

Requer Node.js 22.13+ e Expo CLI via `npx`. Use uma versão do Expo Go compatível com o SDK 58.

```bash
npm install
npx expo start
```

Use o QR code com o Expo Go em um aparelho físico. O acesso à câmera e à galeria é solicitado pelo próprio sistema operacional quando necessário. A vibração depende do aparelho.

## Conectar o modelo depois

Quando o `.tflite` estiver disponível, substitua apenas a resposta demonstrativa de `analyzePhoto` por uma chamada de inferência local. A integração real precisará ler o tensor de saída do modelo YOLO, converter as caixas para as coordenadas da foto apresentada, desenhar essas caixas e classificar se existe uma detecção de buraco. A saída exata depende da variante YOLO e do formato de exportação do modelo.

O projeto não escolhe nem instala uma biblioteca de inferência enquanto o arquivo e sua especificação não existem. A inferência deverá permanecer no dispositivo; a fotografia não precisa sair do aparelho.

# Build
Rodar os comandos abaixo
`npx eas-cli@latest login`
`npm run build:apk`
