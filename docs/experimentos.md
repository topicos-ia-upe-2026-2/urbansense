# Registro de experimentos

> Documente cada execução relevante: data, configuração, hiperparâmetros, dados usados,
> métricas obtidas e observações. Isso fundamenta as seções de resultados da E2, E3 e E4.

## Baseline

| Data | Descrição | Configuração | Métricas (teste) | Observações |
|---|---|---|---|---|
| — | YOLO26n/YOLO11n originais (COCO), sem fine-tuning. | Pesos COCO, 80 classes. | Não aplicável | O COCO não tem as classes `pothole` nem `manhole_cover`; sem ajuste o modelo não produz nenhuma detecção útil (mAP = 0 por construção). |
| 21/11/2026 | Fine-tuning inicial do YOLO11n (E2), usado como baseline da E3. | epochs=50; imgsz=640; batch=8; patience=10; seed=42; device=CPU. | P 0,703; R 0,608; mAP50 0,671; mAP50-95 0,291 | Mesmo dataset dividido (70/15/15, seed 42), sem augmentation direcionado. |

## Versões ajustadas (fine-tuning)

| Data | Descrição | Hiperparâmetros | Dados | Métricas | Observações |
|---|---|---|---|---|---|
| 21/11/2026 | Fine-tuning do YOLO11n com pesos pré-treinados. | epochs=50; imgsz=640; batch=8; patience=10; seed=42; device=CPU. | `Potholes_dataset_dividido` | Teste: P 0,703; R 0,608; mAP50 0,671; mAP50-95 0,291. | Primeira execução ajustada (baseline da E3). |
| 28–29/11/2026 | `potholes-yolo26n-v1`: YOLO26n + augmentation offline direcionado a `manhole_cover`. | epochs=120; imgsz=1088; batch=2; patience=30; cos_lr; mosaic=1.0; mixup=0; seed=42; GPU AMD RX 7600 (ROCm); 3,33 h. | `Potholes_dataset_offline_augmented` (train: 2.125 imgs; +671 caixas de bueiro sintéticas) | Validação: P 0,771; R 0,743; mAP50 0,797; mAP50-95 0,387. **Teste:** P 0,738; R 0,721; mAP50 0,768; mAP50-95 0,352 (buraco 0,704 / bueiro 0,831). | +9,7 p.p. de mAP50 no teste sobre o baseline. Inferência 9,8 ms/imagem em GPU. Pesos em `runs/potholes-yolo26n-v1/weights/best.pt`. |

## Avaliações fora do domínio de treino

| Data | Descrição | Dados | Métricas | Observações |
|---|---|---|---|---|
| 29/11/2026 | `best.pt` no dataset externo Genova Road Damage (Hugging Face `STAM/genova-road-damage`). | 2.682 imagens (502 com alvo); 38 buracos (`D40`) e 583 bueiros (`tombino`). | P 0,203; R 0,043; mAP50 0,025; mAP50-95 0,008. | Queda drástica: outra cidade, outra câmera, outra definição de rótulo. Resultado em `runs/detect/val/`. |
| 29/11/2026 | `best.pt` em vídeo real de motocicleta (validação de uso, Pedro). | 783 quadros, 1920×1080, 30 fps, câmera no capacete; sem rótulos. | 48 quadros com detecção: 22 com buraco (21 corretos na inspeção visual, 1 no retrovisor), 27 com bueiro (todos falsos positivos no guidão/painel). | Vídeo anotado em `runs/detect/predict/`. Análise no README, seção 9. |
