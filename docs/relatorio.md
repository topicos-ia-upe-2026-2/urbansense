# Relatório técnico — UrbanSense

**Integrantes:** Pedro Martins, Gabriel Lopes e Emanuele Maria | **2026.2**

## 1. Problema e contexto

O UrbanSense simplifica o registro de buracos nas vias públicas. Óculos inteligentes Meta Ray-Ban capturam imagens durante o deslocamento, um modelo de visão detecta os buracos, e a ocorrência é georreferenciada e encaminhada ao órgão municipal, sem que o usuário precise pegar o celular.

## 2. Fundamentação científica

**Artigo-base:** Lieskovská et al., *Automatic pothole detection*, Transportation Research Procedia 74 (2023), https://doi.org/10.1016/j.trpro.2023.11.257. O artigo compara Faster R-CNN, Sparse R-CNN e YOLOv3/v5/v7 na detecção de buracos e tampas de bueiro (melhor resultado: YOLOv7, com 0,880 de mAP@0.5). O UrbanSense mantém a mesma tarefa, as mesmas classes, as mesmas métricas e a divisão 70/15/15.

## 3. Modelo e adaptação

- **Modelo:** YOLO26n (Ultralytics, 2,39 M de parâmetros, NMS-free), pré-treinado no COCO.
- **Adaptação:** fine-tuning para `pothole` e `manhole_cover` (contraexemplo) com entrada de 1088 px, 120 épocas e cos_lr.
- **Augmentation:** offline e direcionado à classe minoritária, com clima sintético e copy-paste de bueiros, aplicado só no treino.
- **Hardware:** GPU AMD RX 7600 (ROCm); o treino levou 3,33 h.

## 4. Dados

Dataset Figshare *Pothole detection using computer vision in challenging conditions* (https://doi.org/10.6084/m9.figshare.21214400): 2.099 imagens de 1920 × 1080 px, 3.608 caixas e cinco condições de captura (dia, entardecer, noite, chuva, pôr do sol). A divisão estratificada 70/15/15 (semente 42) resulta em 1.469 imagens de treino, 315 de validação e 315 de teste.

## 5. Experimentos

Detalhes em `experimentos.md`; decisões em `decisoes.md`.

| Modelo | Entrada | P | R | mAP@0.5 | mAP@[0.5:0.95] |
|---|---:|---:|---:|---:|---:|
| Baseline: YOLO11n ajustado (E2) | 640 | 0,703 | 0,608 | 0,671 | 0,291 |
| **YOLO26n ajustado (E3)** | 1088 | **0,738** | **0,721** | **0,768** | **0,352** |

Os valores são do conjunto de teste. Por classe, o AP50 foi 0,704 para buraco e 0,831 para bueiro. A latência de inferência ficou em ~10 ms por imagem em GPU e ~180 ms em CPU.

## 6. Aplicação

O aplicativo captura imagens periodicamente, condicionado ao movimento, e as envia a uma API FastAPI com o modelo residente em memória. A API devolve uma mensagem de feedback por voz e encaminha a ocorrência georreferenciada. A inferência de referência está em `src/inferir.py`. A infraestrutura é uma VPS Oracle Cloud Free com Docker Compose.

## 7. Resultados e análise de falhas

- **Sucessos:** boa detecção de buracos próximos, inclusive à noite (recall 0,82) e na chuva.
- **Falhas no domínio:**
  - Perda de buracos pequenos e distantes (161 caixas perdidas no teste).
  - Falsos positivos em sombras.
  - Anotações incompletas, que penalizam detecções corretas.
- **Fora do domínio:** no dataset Genova Road Damage, o mAP@0.5 cai para 0,025.
- **Uso real:** no vídeo de motocicleta, o modelo detecta buracos reais da pista, mas confunde o guidão com tampa de bueiro. Por isso, `manhole_cover` não gera ocorrência na aplicação.

Os exemplos com figuras estão nas seções 9 e 10 do README.

## 8. Limitações e uso responsável

As principais limitações são:
- um único tipo de câmera no treino (veicular);
- a baixa generalização para outras vias e pontos de vista;
- a inconsistência das anotações;
- a dependência de conectividade.

O sistema registra o problema, não a pessoa.

Como trabalhos futuros, prevemos:
- coletar imagens de motocicleta e dos óculos em vias brasileiras;
- recortar a região do veículo (ROI) antes da inferência;
- revisar as anotações;
- validar com usuários externos do público-alvo.

## 9. Referências

- LIESKOVSKÁ, E. et al. Automatic pothole detection. *Transportation Research Procedia*, v. 74, p. 1164–1170, 2023. DOI: 10.1016/j.trpro.2023.11.257.
- Pothole detection using computer vision in challenging conditions. Figshare, 2022. DOI: 10.6084/m9.figshare.21214400.
- STAM. Genova Road Damage. Hugging Face Datasets. https://huggingface.co/datasets/STAM/genova-road-damage.
- JOCHER, G. et al. Ultralytics YOLO. https://github.com/ultralytics/ultralytics.
