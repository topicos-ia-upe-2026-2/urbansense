# Registro do experimento — Fine-tuning inicial

Responsável: PEDRO
Data: 2026-11-30 06:29:39 -03
Tipo de execução: Fine-tuning inicial (YOLO11n)

## Configuração

- Modelo de origem: yolo11n.pt
- Pesos pré-treinados: sim
- Épocas máximas: 50
- Tamanho de imagem: 640
- Batch: 8
- Paciência: 10
- Dispositivo: cpu
- Semente: 42
- Dataset: /home/emanuele/Documentos/ProjetosFaculdade/urbansense/data/Potholes_dataset_dividido/data.yaml

## Resultados no conjunto de teste

- Precision: 0.6874
- Recall: 0.6161
- mAP50: 0.6754
- mAP50-95: 0.2911

## Análise dos resultados

Preencher após analisar:

- Distribuição e quantidade de exemplos por classe:
- Classes com poucas anotações:
- Falsos positivos observados:
- Falsos negativos observados:
- Qualidade/consistência das caixas anotadas:
- Sinais de overfitting ou underfitting nas curvas:
- Limitações de tempo/desempenho por treinamento em CPU:

## Ações para a próxima execução

1. Revisar os erros nas imagens de teste e validação, classificando falsos positivos e falsos negativos.
2. Conferir o balanceamento das classes e a quantidade de instâncias por subconjunto.
3. Auditar as anotações YOLO para identificar caixas ausentes, incorretas ou inconsistentes.
4. Ajustar hiperparâmetros com base no conjunto de validação, sem utilizar o teste para seleção.
5. Executar nova rodada identificada com outro nome, preservando esta execução.
6. Comparar os resultados utilizando as mesmas métricas e protocolo.

## Artefatos gerados

- Configuração: /home/emanuele/Documentos/ProjetosFaculdade/urbansense/artifacts/potholes-yolo11n-finetuning-v1/configuracao_treino.json
- Ambiente: /home/emanuele/Documentos/ProjetosFaculdade/urbansense/artifacts/potholes-yolo11n-finetuning-v1/ambiente.json
- Dependências: /home/emanuele/Documentos/ProjetosFaculdade/urbansense/artifacts/potholes-yolo11n-finetuning-v1-2/pip_freeze.txt
- Histórico de treinamento: /home/emanuele/Documentos/ProjetosFaculdade/urbansense/artifacts/potholes-yolo11n-finetuning-v1-2/results.csv
- Métricas de teste: /home/emanuele/Documentos/ProjetosFaculdade/urbansense/artifacts/potholes-yolo11n-finetuning-v1-2/metricas_teste.json
- Métricas por classe: /home/emanuele/Documentos/ProjetosFaculdade/urbansense/artifacts/potholes-yolo11n-finetuning-v1-2/metricas_por_classe.csv
- Comparação visual: /home/emanuele/Documentos/ProjetosFaculdade/urbansense/artifacts/potholes-yolo11n-finetuning-v1-2/comparacao_verdade_vs_previsao_v1.png
- Pesos ajustados: /home/emanuele/Documentos/ProjetosFaculdade/urbansense/runs/potholes-yolo11n-finetuning-v1-2/weights/best.pt
- Diretório do treinamento: /home/emanuele/Documentos/ProjetosFaculdade/urbansense/runs/potholes-yolo11n-finetuning-v1-2
