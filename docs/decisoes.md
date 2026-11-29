# Registro de decisões do projeto

> Cada decisão relevante de projeto (troca de modelo, redução de escopo, mudança de dados,
> escolha de aplicação) deve ser registrada aqui com data, decisão tomada e justificativa.
> Mudanças relevantes de problema, artigo, modelo ou dados devem ser comunicadas ao professor
> antes de comprometer as próximas entregas.

| Data | Decisão | Justificativa | Impacto nas entregas |
|---|---|---|---|
| 15/11/2026 | Trocar o dataset do Roboflow (Trash + pothole) pelo dataset do Figshare (pothole + manhole_cover). | Anotações de resíduos inconsistentes; o Figshare traz condições difíceis (noite, chuva, pôr do sol) e é próximo ao artigo-base. | A classe de resíduos sai do escopo do modelo; `manhole_cover` entra como contraexemplo. |
| 28/11/2026 | Trocar YOLO11n por YOLO26n e subir a resolução para 1088 px. | YOLO26 é NMS-free e tem melhor desempenho em objetos pequenos; 88% dos buracos têm área < 96² px, e 640 px perdia detalhe. | Novo experimento `potholes-yolo26n-v1`; o YOLO11n de 640 px vira baseline. |
| 28/11/2026 | Augmentation offline direcionado (copy-paste + clima sintético) só para `manhole_cover` no treino. | Classe minoritária (12% das caixas). Val/teste ficaram intactos para não contaminar a avaliação. | Bueiros no treino passam de 312 para 983 caixas. |
| 29/11/2026 | Comprimir o vídeo de validação real para 960×540 MP4. | O original (`test.avi`, 76 MB) ultrapassa o limite de 50 MB do CI. | O `test.avi` foi removido; o vídeo anotado está em `runs/detect/predict/test_moto_960p.mp4`. |
| 29/11/2026 | `manhole_cover` não gera ocorrência na aplicação. | É classe de contraexemplo, não defeito; e no teste real todos os seus disparos foram falsos positivos no guidão. | `src/inferir.py` só reporta buracos na mensagem ao usuário. |
