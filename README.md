# UrbanSense AI

*Evento:* AI Glasses Brasil  
*Disciplina:* Tópicos Avançados de IA - 2026.2  
*Equipe acadêmica:* Pedro Martins, Gabriel Lopes e Emanuele Maria

> **Início rápido:** `pip install -r requirements.txt` e `python src/inferir.py --source exemplos/imagens`.
> Os pesos ajustados já estão no repositório; veja a [seção 8](#8-como-executar).
> Para a demonstração ao vivo no celular, veja a [seção 8.5](#85-aplicativo-com-vídeo-ao-vivo).

## Sumário

1. [Problema e usuários-alvo](#1-problema-e-usuários-alvo)
2. [Solução e escopo](#2-solução-e-escopo)
3. [Artigo-base](#3-artigo-base)
4. [Modelo pré-treinado](#4-modelo-pré-treinado)
5. [Conjunto de dados](#5-conjunto-de-dados)
6. [Arquitetura](#6-arquitetura)
7. [Adaptação e resultados](#7-adaptação-e-resultados)
8. [Como executar](#8-como-executar)
9. [Exemplos de sucesso e de falha](#9-exemplos-de-sucesso-e-de-falha)
10. [Validação de uso: teste com vídeo de motociclista](#10-validação-de-uso-teste-com-vídeo-de-motociclista)
11. [Limitações e próximos passos](#11-limitações-e-próximos-passos)

## 1. Problema e usuários-alvo

O registro de irregularidades urbanas, como buracos nas vias, exige que o cidadão interrompa seu deslocamento, pegue o celular, abra um aplicativo, fotografe, classifique o problema e informe sua localização. Esse processo pode consumir de 60 a 120 segundos e desestimula principalmente quem circula com as mãos ocupadas. Como consequência, muitas ocorrências não são comunicadas, e os registros municipais tendem a ser esparsos e imprecisos.

O UrbanSense atende a três perfis:
- *Usuário primário:* entregadores, mototaxistas, ciclistas, agentes comunitários, motoristas e pedestres, que identificam problemas durante seus trajetos.
- *Usuário receptor:* ouvidorias e secretarias municipais de infraestrutura, que recebem ocorrências georreferenciadas, classificadas por IA e acompanhadas de imagem.
- *Beneficiário final:* população, conselhos de bairro e gestão municipal, que podem utilizar os registros para priorizar e planejar ações de manutenção.

A captura ocorre durante o deslocamento, no momento em que a irregularidade é visualizada, sem exigir interação contínua com o smartphone.

## 2. Solução e escopo

O UrbanSense é um sistema de identificação de irregularidades urbanas por visão computacional. A proposta completa usa óculos inteligentes Meta Ray-Ban, aplicativo móvel e uma API: a câmera captura imagens durante o deslocamento, o modelo identifica **buracos (pothole)**, o GPS fornece as coordenadas e a ocorrência é encaminhada ao órgão responsável. O modelo também reconhece **tampas de bueiro (manhole_cover)**, mas só como contraexemplo: elas não contam como buraco.

**O que esta versão entrega:** o app usa a câmera do celular, envia um quadro a cada 2 segundos a um servidor na rede local, mostra o que o **YOLO26n ajustado** detectou e toca um aviso quando há buraco.

| Implementado | Planejado (não implementado) |
|---|---|
| Captura periódica pela câmera do celular | Óculos Meta Ray-Ban e captura condicionada ao movimento |
| Detecção de buracos com YOLO26n (bueiro como contraexemplo) | Georreferenciamento por GPS |
| Servidor de inferência na rede local | API hospedada na nuvem |
| Contagem, confiança e aviso sonoro no celular | Registro e envio da ocorrência ao órgão municipal; mensagem por voz |

Ficam fora do escopo: vídeo analisado quadro a quadro, resíduos e outras categorias (ver `docs/decisoes.md`), rastreamento contínuo do usuário e acompanhamento da resolução.

## 3. Artigo-base

**Título:** Automatic pothole detection. *Transportation Research Procedia*, v. 74, p. 1164–1170, anais da TRANSCOM 2023.  
**Autores:** Eva Lieskovská, Maroš Jakubec, Boris Bučko e Katarína Zábovská (2023).  
**DOI:** https://doi.org/10.1016/j.trpro.2023.11.257

**Método:** o artigo usa 1.052 imagens de 1920 × 1080 px extraídas de vídeos de câmera veicular, com 1.896 buracos e 232 tampas de bueiro anotados. A segunda classe foi incluída para que tampas circulares não fossem confundidas com buracos. Os dados são divididos em 70/15/15 e cinco detectores são comparados: Faster R-CNN (o pior desempenho), Sparse R-CNN, YOLOv3, YOLOv5 e YOLOv7. O YOLOv7 foi o melhor, com 0,880 de mAP@0.5 e 40% de mAP@[0.5:0.95].

**O que aproveitamos:** o paradigma de detecção de estágio único da família YOLO; o treinamento supervisionado com divisão 70/15/15; as métricas mAP@0.5 e mAP@[0.5:0.95]; e a mesma formulação de classes (buraco + tampa de bueiro como contraexemplo). A pasta `Clear_weather` do nosso dataset tem exatamente os números do artigo (1.052 imagens, 1.896 buracos, 232 bueiros). As demais pastas acrescentam noite, chuva, entardecer e pôr do sol.

## 4. Modelo pré-treinado

- **Nome e versão:** YOLO26n (variante nano da família Ultralytics YOLO26), arquivo `yolo26n.pt`.
- **Origem dos pesos:** Ultralytics, pré-treinado no COCO (80 classes). Download: https://github.com/ultralytics/assets/releases/download/v8.4.0/yolo26n.pt. Uma cópia está em `runs/weights/yolo26n.pt`.
- **Licença:** AGPL-3.0, com licença corporativa alternativa oferecida pela Ultralytics. O uso neste trabalho é acadêmico.
- **Tamanho:** 2,39 milhões de parâmetros e 5,4 GFLOPs, leve o bastante para rodar na API em CPU.
- **Por que YOLO26n:** é NMS-free (sem supressão de não máximos no pós-processamento) e traz melhorias para objetos pequenos. Isso pesa aqui, porque 88% dos buracos têm área menor que 96² px. Ele substituiu o YOLO11n da E2, e a troca está registrada em `docs/decisoes.md`.
- **Relação com o artigo:** mesma tarefa, mesmo paradigma de estágio único (backbone, neck e head) e mesmas métricas. O YOLO26n é uma evolução direta dos YOLOv3/v5/v7 avaliados no artigo.

## 5. Conjunto de dados

**Fonte:** Figshare, *"Pothole detection using computer vision in challenging conditions"*, https://doi.org/10.6084/m9.figshare.21214400 **O dataset não está no repositório.** Veja a seção 8.3 para baixar.

### 5.1 Classes

Anotações em caixas no formato YOLO (`classe x_centro y_centro largura altura`, normalizados entre 0 e 1):

| ID | Classe | Descrição | Caixas | % |
|----|--------|-----------|-------:|--:|
| 0 | Buraco (*pothole*) | Depressões e falhas no pavimento | 3.166 | 87,8% |
| 1 | Tampa de bueiro (*manhole cover*) | Tampas metálicas circulares, que não são defeitos | 442 | 12,2% |

Os nomes das classes foram inferidos pela inspeção visual das anotações, porque o conjunto não traz arquivo de definição e os rótulos vêm só como 0 e 1.

### 5.2 Composição e divisão

São **2.099 imagens** JPEG de 1920 × 1080 px, com **3.608 caixas**. Do total, 589 imagens (28%) não têm objetos e servem como exemplos negativos.

| Pasta | Condição | Imagens | Buracos | Tampas |
|-------|----------|--------:|--------:|-------:|
| Clear_weather | Tempo claro, dia | 1.052 | 1.896 | 232 |
| Evening | Entardecer | 250 | 286 | 53 |
| Night | Noite | 310 | 220 | 42 |
| Rain | Chuva / pavimento molhado | 286 | 400 | 75 |
| Sunset | Pôr do sol | 201 | 364 | 40 |

A divisão é feita por `src/pre-processamento.ipynb`: 70/15/15, estratificada pela combinação de classes da imagem, com semente 42. O resultado é **1.469 imagens de treino, 315 de validação e 315 de teste**. O augmentation (seção 7) é aplicado **só no treino**. Validação e teste ficam intactos.

### 5.3 Características das imagens

- **Ponto de vista:** câmera atrás do para-brisa, com o capô visível na parte inferior e data/hora no canto inferior direito.
- **Iluminação:** de dia há sombras de árvores e viadutos. Na chuva há reflexos e gotas no para-brisa. À noite, o brilho médio é cerca de 5 vezes menor, e só os faróis iluminam a via.
- **Tamanho dos objetos:** mediana de cerca de 90 × 37 px num quadro de 1920 × 1080. Por isso o treino usa 1088 px de entrada, e não 640.

## 6. Arquitetura

```text
Celular (Expo Go) ── quadro JPEG a cada 2 s ──> src/servir_app.py (computador, rede local)
       ▲                                                    │ YOLO26n ajustado
       └──── contagem, classes, confianças e caixas ────────┘
```

- **Câmera:** câmera traseira do celular. Se uma análise ainda está em andamento, o app pula o próximo disparo.
- **IA:** o YOLO26n ajustado é carregado uma única vez e reutilizado entre requisições.
  - *Pré-processamento:* correção da orientação, redimensionamento com letterbox para 1088 px e normalização dos pixels para [0, 1].
  - *Pós-processamento:* filtro de confiança (0,25) e contagem apenas das detecções de `pothole`. O `src/inferir.py` aplica a mesma regra e gera a mensagem textual.
- **Servidor:** `src/servir_app.py`, em Python, com as rotas `GET /health` e `POST /infer`. Não tem autenticação nem HTTPS: use apenas em rede confiável.
- **Retorno:** o app mostra a contagem e as confianças e toca um aviso sonoro quando há buraco. As caixas ainda não são desenhadas na tela.

**Arquitetura pretendida:** óculos Meta Ray-Ban (Meta Wearables Device Access Toolkit), API hospedada na nuvem, GPS, mensagem por voz e envio da ocorrência.

O princípio de privacidade do projeto é *"registrar o problema, não a pessoa"*. O servidor analisa as imagens em memória, e o app apaga o JPEG temporário depois da requisição.

## 7. Adaptação e resultados

### 7.1 Configuração do experimento `potholes-yolo26n-v1`

| Item | Valor |
|---|---|
| Modelo base | `yolo26n.pt` (COCO) |
| Épocas / paciência | 120 / 30, com `cos_lr` |
| Entrada / batch | 1088 px / 2 |
| Augmentation offline (só treino) | 3 variações por imagem que só tem bueiro, com chuva, noite, pôr do sol e sombras (Albumentations), mais copy-paste de bueiros em imagens negativas. Bueiros no treino: 312 → 983 caixas. |
| Augmentation online | mosaic 1.0, scale 0.5, fliplr 0.5, shear 2, HSV suavizado, erasing 0.2, mixup 0 |
| Hardware / tempo | GPU AMD Radeon RX 7600 8 GB (ROCm); 3,33 h |
| Semente | 42 (`deterministic=True`) |

Configuração completa: `runs/potholes-yolo26n-v1/args.yaml`. Ambiente: `artifacts/potholes-yolo26n-v1/pip_freeze.txt`.

### 7.2 Comparação com o baseline (conjunto de teste, 315 imagens não usadas no ajuste)

| Modelo | Entrada | P | R | mAP@0.5 | mAP@[0.5:0.95] |
|---|---:|---:|---:|---:|---:|
| YOLO26n / YOLO11n originais (COCO) | — | — | — | 0 (sem as classes) | 0 |
| Baseline: YOLO11n ajustado (E2, 50 épocas, CPU) | 640 | 0,703 | 0,608 | 0,671 | 0,291 |
| **YOLO26n ajustado (E3)** | 1088 | **0,738** | **0,721** | **0,768** | **0,352** |

Por classe no teste: buraco com AP50 0,704 (467 caixas) e tampa de bueiro com AP50 0,831 (64 caixas). Na validação, o mAP@0.5 foi 0,797.

O ganho foi de +9,7 p.p. de mAP@0.5 e +11,3 p.p. de recall. Mas mudamos várias coisas ao mesmo tempo: modelo, resolução, augmentation e épocas. A tabela não isola o efeito de cada uma.

**Latência (só inferência, por imagem 1920 × 1080):**
- ~6–10 ms em GPU (RX 7600).
- ~180 ms em CPU (máquina Windows de desenvolvimento, medido com `src/inferir.py`).

Como o app faz captura periódica (um quadro a cada 2 s) e não vídeo contínuo, a CPU é suficiente.

### 7.3 Recall por condição de captura (teste, conf 0,25, IoU ≥ 0,5)

Calculado imagem a imagem com o `best.pt` sobre as 315 imagens de teste:

| Condição | Objetos | Acertos | Falsos positivos | Recall |
|---|---:|---:|---:|---:|
| Tempo claro | 316 | 222 | 68 | 0,70 |
| Entardecer | 53 | 36 | 15 | 0,68 |
| Noite | 38 | 31 | 11 | 0,82 |
| Chuva | 61 | 38 | 16 | 0,62 |
| Pôr do sol | 63 | 43 | 22 | 0,68 |

Nas 88 imagens negativas do teste, 79 (90%) ficaram sem nenhuma detecção.

### 7.4 Avaliação fora do domínio (Genova Road Damage)

O `best.pt` foi avaliado sem nenhum ajuste no dataset externo `STAM/genova-road-damage` (Hugging Face, anotações CC BY 4.0): 2.682 imagens, 38 buracos e 583 bueiros. Os resultados foram **mAP@0.5 de 0,025**, P 0,203 e R 0,043.

O modelo praticamente não generaliza para outra cidade, outra câmera e outra convenção de rótulo. Esse é o principal risco para o uso real e é discutido nas seções 10 e 11. Notebook: `src/out_of_domain.ipynb`; saídas em `runs/detect/val/`.

## 8. Como executar

### 8.1 Estrutura

```text
src/
├── pre-processamento.ipynb  # valida o dataset e divide 70/15/15
├── fine_tuning.ipynb        # augmentation offline, fine-tuning do YOLO26n, avaliação no teste
├── out_of_domain.ipynb      # avaliação no dataset externo Genova Road Damage
├── real_domain.ipynb        # inferência no vídeo real de motocicleta
├── inferir.py               # inferência por linha de comando (imagem, pasta ou vídeo)
└── servir_app.py            # servidor de inferência usado pelo aplicativo
runs/app-urbansense.ini      # modelo, classe, resolução e confiança usados pelo servidor
artifacts/app-urbansense/    # aplicativo móvel (Expo)
exemplos/imagens/            # 6 imagens do conjunto de TESTE + rótulos YOLO (dados de exemplo)
runs/potholes-yolo26n-v1/    # treino: curvas, matrizes de confusão e pesos (best.pt, last.pt)
runs/potholes-yolo26n-v1-test/  # avaliação no conjunto de teste
runs/detect/val/             # avaliação fora do domínio
runs/detect/predict/         # vídeo de motocicleta com as detecções
runs/weights/yolo26n.pt      # pesos base (COCO)
artifacts/potholes-yolo26n-v1/  # curvas de loss e métricas, pip_freeze.txt
docs/                        # experimentos, decisões, relatório e figuras
```

Os notebooks localizam a raiz procurando uma pasta chamada `urbansense`. Mantenha esse nome ao clonar.

### 8.2 Dependências

Python 3.12 ou superior (o treino foi feito em 3.14).

```bash
git clone https://github.com/topicos-ia-upe-2026-2/urbansense.git urbansense
cd urbansense
python -m venv .venv
# Windows: .venv\Scripts\activate    |    Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
```

O `requirements.txt` instala o PyTorch padrão do PyPI. Para usar GPU, instale antes o `torch` da sua plataforma (CUDA ou ROCm) seguindo https://pytorch.org/get-started/locally/. Os pacotes principais são `ultralytics==8.4.220`, `torch`, `opencv-python`, `albumentations` (só para o treino) e `datasets` (só para a avaliação fora do domínio).

### 8.3 Obtenção dos pesos

O projeto **não usa adaptadores** (como LoRA): o fine-tuning gera um arquivo de pesos completo, o `best.pt`, que é tudo o que a inferência precisa.

| Arquivo | O que é | Como obter |
|---|---|---|
| `runs/potholes-yolo26n-v1/weights/best.pt` | **Modelo ajustado** (5,5 MB), usado em toda a inferência | Já versionado: vem com o `git clone` |
| `runs/potholes-yolo26n-v1/weights/last.pt` | Pesos da última época | Já versionado |
| `runs/weights/yolo26n.pt` | Pesos base COCO, ponto de partida do fine-tuning | Já versionado. Também baixa sozinho no primeiro `YOLO("yolo26n.pt")` ou pelo link da seção 4 |

Para gerar os pesos de novo, siga a seção 8.6. Para usar em código:

```python
from ultralytics import YOLO
model = YOLO("runs/potholes-yolo26n-v1/weights/best.pt")
results = model.predict("exemplos/imagens/noite_3_objetos.jpg", imgsz=1088, conf=0.25)
```

### 8.4 Inferência com os dados de exemplo

A pasta `exemplos/imagens/` tem 6 imagens do **conjunto de teste**, que o modelo não viu no treino. Cada uma vem com seu `.txt` de gabarito: 3 casos de sucesso e 3 de falha, descritos na seção 9.

```bash
# Pasta inteira (salva as imagens anotadas em runs/inferencia/exemplos/)
python src/inferir.py --source exemplos/imagens

# Uma imagem, com confiança mínima maior
python src/inferir.py --source exemplos/imagens/chuva_2_objetos.jpg --conf 0.4

# Vídeo, usando GPU
python src/inferir.py --source caminho/do/video.mp4 --device 0
```

Saída esperada (trecho):

```text
noite_3_objetos.jpg: 3 buraco(s) detectado(s). Ocorrência registrada.
  - buraco: 0.59  caixa=(1077, 897, 1143, 936)
  - buraco: 0.57  caixa=(670, 819, 761, 848)
  - buraco: 0.57  caixa=(886, 803, 940, 828)
```

O mesmo pode ser feito pela CLI do Ultralytics:

```bash
yolo predict model=runs/potholes-yolo26n-v1/weights/best.pt source=exemplos/imagens imgsz=1088 conf=0.25
```

### 8.5 Aplicativo com vídeo ao vivo

**Requisitos:** Node.js 22.13+, Expo Go compatível com o SDK 58 no celular, e celular e computador na mesma rede Wi-Fi.

1. Na raiz do projeto, com as dependências da seção 8.2 instaladas, inicie o servidor:
   ```bash
   python src/servir_app.py --host 0.0.0.0
   ```
2. Em outro terminal, inicie o aplicativo:
   ```bash
   cd artifacts/app-urbansense
   npm install
   npm start -- --lan --go
   ```
   No PowerShell, use `npm.cmd` no lugar de `npm` se a execução de scripts estiver bloqueada.
3. Leia o QR code com o Expo Go, toque em **Vídeo ao vivo → Iniciar monitoramento** e permita o acesso à câmera.

O app procura o servidor na porta 8000 do mesmo IP anunciado pelo Expo. Para usar outro endereço, defina `EXPO_PUBLIC_INFERENCE_URL` antes do `npm start`. Se o celular não conectar, verifique se o firewall do computador libera a porta 8000.

O servidor usa CPU por padrão (`--device 0` para GPU). O modelo é definido em `runs/app-urbansense.ini`. Detalhes em [artifacts/app-urbansense/README.md](artifacts/app-urbansense/README.md).

> O modo de **foto** do app (tirar foto ou escolher da galeria) é apenas ilustrativo: a caixa exibida é fixa e não vem do modelo. A detecção real está no **Vídeo ao vivo**.

### 8.6 Reproduzir o treino e a avaliação completos

1. **Dataset:** baixe-o no Figshare (https://doi.org/10.6084/m9.figshare.21214400) e extraia as pastas `Clear_weather`, `Evening`, `Night`, `Rain` e `Sunset` (cada uma com `.jpg` + `.txt`) em `data/dataset/`.
2. **Pré-processamento:** execute `src/pre-processamento.ipynb`. Ele gera `data/Potholes_dataset_dividido/` com `data.yaml` e `manifest.csv`.
3. **Fine-tuning:** execute `src/fine_tuning.ipynb`.
   - Ele gera `data/Potholes_dataset_offline_augmented/`, treina e avalia no teste.
   - As saídas vão para `runs/potholes-yolo26n-v1/` e `artifacts/potholes-yolo26n-v1/`.
   - Use `NEW_VERSION = True` para criar uma nova versão (`-v2`) em vez de reaproveitar a existente.
   - Com 8 GB de VRAM, mantenha `BATCH_SIZE = 2`. Em CPU, o treino é inviável no tempo da disciplina.
4. **Avaliar no teste sem treinar:**
   ```bash
   yolo val model=runs/potholes-yolo26n-v1/weights/best.pt data=data/Potholes_dataset_dividido/data.yaml split=test imgsz=1088
   ```
5. **Fora do domínio:** execute `src/out_of_domain.ipynb`. Ele baixa o dataset do Hugging Face e precisa do pacote `datasets`.
6. **Vídeo real:** coloque o vídeo em `data/test.mp4` e execute `src/real_domain.ipynb`.

## 9. Exemplos de sucesso e de falha

Todos os casos abaixo são do **conjunto de teste**. À esquerda está o gabarito (verde) e à direita a predição do modelo. As imagens originais estão em `exemplos/imagens/`.

### Sucessos

**Dia, 5 objetos: 5/5 corretos, inclusive a tampa de bueiro, sem falsos positivos.**
![Sucesso: dia](docs/img/teste_sucesso_dia_5_objetos.jpg)

**Noite, só com faróis: 3/3 buracos detectados.** À noite, o recall no teste foi de 0,82, acima da média. O augmentation de escurecimento pode ter contribuído, mas a amostra é pequena (38 objetos).
![Sucesso: noite](docs/img/teste_sucesso_noite_3_objetos.jpg)

**Chuva, com pavimento molhado e reflexos: 2/2 corretos.**
![Sucesso: chuva](docs/img/teste_sucesso_chuva_2_objetos.jpg)

### Falhas

**Pôr do sol: o modelo perde buracos pequenos e distantes (2 de 6 detectados).** Esse é o erro mais comum (161 caixas perdidas no teste). Os objetos distantes ocupam poucos pixels mesmo com entrada de 1088.
![Falha: buracos perdidos](docs/img/teste_falha_por_do_sol_buracos_perdidos.jpg)

**Rua muito danificada: 5 "falsos positivos" que provavelmente não são erros do modelo.** O bueiro e 4 buracos batem com o gabarito. As caixas extras caem sobre buracos e remendos reais que não foram anotados, ou agrupam numa caixa só o que o gabarito separa em várias. Isso mostra que parte da precisão medida é limitada pela inconsistência da anotação.
![Falha: falsos positivos](docs/img/teste_falha_dia_falsos_positivos.jpg)

**Imagem sem nenhum defeito: falso positivo em sombra de árvore (conf 0,44).** Sombras e manchas no asfalto são um padrão recorrente de falso positivo. No teste, 9 das 88 imagens negativas tiveram algum disparo.
![Falha: negativo](docs/img/teste_falha_negativo_falso_positivo.jpg)

## 10. Validação de uso: teste com vídeo de motociclista

**Quem e como:** Pedro executou o `best.pt` (conf 0,25, 1088 px) num vídeo de câmera montada em motocicleta, colocando-se no lugar de um motoqueiro, que é um dos usuários primários (entregadores e mototaxistas). O vídeo tem 783 quadros, 1920 × 1080 px a 30 fps, numa estrada de pista simples com asfalto degradado e a moto em velocidade baixa.

**Feedback do Pedro:** ele gostou do resultado. O modelo consegue perceber os buracos da pista do ponto de vista de quem pilota, o que confirma o valor do produto para esse público. O pedido foi incorporar esse caso como feedback de uso real.

**O que o vídeo mostra (inspeção quadro a quadro):**

| | Quadros | Observação |
|---|---:|---|
| Total | 783 | — |
| Com alguma detecção | 48 (6%) | — |
| Com `pothole` | 22 | Nos quadros inspecionados, as caixas caem sobre buracos reais da pista. Exceção: o quadro 472, com falso positivo no retrovisor. |
| Com `manhole_cover` | 27 | **Todos falsos positivos** sobre o guidão e o painel da moto. Não há bueiros no trecho. |

Inferência: 6,3 ms por quadro em GPU. Vídeo anotado: `runs/detect/predict/test_moto_960p.mp4`.

| Sucesso: buraco na lateral da pista | Sucesso: buraco à frente da moto |
|---|---|
| ![](docs/img/real_sucesso_buraco_f117.jpg) | ![](docs/img/real_sucesso_buraco_f589.jpg) |
| **Falha: guidão confundido com tampa de bueiro** | **Falha: buraco no retrovisor** |
| ![](docs/img/real_falha_guidao_f486.jpg) | ![](docs/img/real_falha_retrovisor_f472.jpg) |

**Leitura e mudanças que o feedback gerou:**

1. **O modelo transfere para o ponto de vista do motociclista, mas com recall baixo.** Ele acerta os buracos grandes e próximos, mas deixa passar trechos de remendo e asfalto degradado. O quadro 300 é um exemplo: `docs/img/real_falha_nao_detectado_f300.jpg`. Como o app captura imagens periodicamente, um buraco visível em vários quadros tem várias chances de ser detectado, o que compensa em parte o recall baixo.
2. **A carenagem da moto ocupa a parte de baixo do quadro, onde no dataset fica o capô do carro.** O modelo nunca viu guidão nem painel, e os confunde com bueiro.
   - **Ação aplicada:** `manhole_cover` não conta como buraco nem dispara o aviso sonoro (`src/inferir.py` e `src/servir_app.py`; decisão em `docs/decisoes.md`). O app ainda lista a classe entre as detecções na tela.
   - **Ação planejada:** recortar a região inferior do quadro (ROI) antes da inferência quando a captura for de motocicleta ou de óculos.
3. **Ressalva:** o Pedro faz parte da equipe e avaliou no papel de motociclista. Ainda falta ouvir um entregador ou mototaxista de fora do grupo usando o protótipo (ver seção 11).

## 11. Limitações e próximos passos

- **Generalização:** fora do domínio, o mAP@0.5 cai para 0,025 (Genova), e o vídeo de moto mostra confusão com a própria carenagem. O treino tem um único tipo de câmera (veicular, atrás do para-brisa) e vias de uma mesma região. Faltam imagens brasileiras, de motocicleta e de óculos.
- **Anotação:** há buracos reais sem anotação no teste e diferença de granularidade entre caixas, o que distorce a precisão medida.
- **Objetos pequenos e distantes:** são a principal fonte de falsos negativos.
- **Captura periódica:** pode perder ocorrências entre duas imagens.
- **Protótipo:** depende de um computador na mesma rede e ainda não tem óculos, GPS nem envio de ocorrências.
- **Próximos passos:**
  - Coletar e anotar quadros de motocicleta e dos óculos Meta Ray-Ban em vias brasileiras.
  - Aplicar ROI para excluir o veículo do quadro.
  - Revisar as anotações do teste.
  - Fazer um ablation separando o efeito do modelo, da resolução e do augmentation.
  - Validar com um usuário externo do público-alvo.
  - Avaliar um VLM para auditoria contextual das ocorrências.

### Divisão das atividades

- *Emanuele:* adaptação do pipeline, configuração do ambiente e integração do treinamento com GPU.
- *Gabriel:* preparação do conjunto de dados, revisão das anotações, documentação da E3, exemplos de sucesso e falha e script de inferência.
- *Pedro:* fine-tuning do YOLO26n, avaliação fora do domínio e teste com vídeo real de motocicleta.
