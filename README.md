# GURPS 4ª Edição — Sistema para Foundry VTT

Sistema completo de GURPS 4ª Edição para Foundry VTT v11/v12, em português brasileiro.

---

## 📦 Instalação

### Método 1 — Instalação Manual (recomendado)

1. Extraia o arquivo `gurps4e-sistema.zip`
2. Copie a pasta `gurps4e-sistema` para dentro de:
   - **Windows:** `C:\Users\SeuUsuário\AppData\Local\FoundryVTT\Data\systems\`
   - **Linux/Mac:** `~/.local/share/FoundryVTT/Data/systems/`
   - **Docker:** volume mapeado em `/data/systems/`
3. Reinicie o Foundry VTT
4. Ao criar um novo Mundo, selecione **"GURPS 4ª Edição"** como sistema

---

## 🎲 Funcionalidades

### Ficha do Personagem
- **Identificação:** Nome, jogador, campanha, raça, TL, SM
- **Atributos Primários:** ST, DX, IQ, HT com custo automático em pontos
- **Atributos Secundários:** Bônus de PV, PF, Vontade, Percepção, Velocidade, Movimento
- **Atributos Derivados** (todos calculados automaticamente):
  - PV máximo, PF máximo, Vontade, Percepção
  - Velocidade Básica, Movimento Básico
  - Esquiva (com e sem penalidade de encumbrance)
  - Iniciativa (com bônus de Reflexos de Combate automático)
  - DR Total (soma das armaduras equipadas)
  - Carga Básica (BL = ST²/5)
  - Impulso (thr) e Golpe (sw) pela tabela oficial
  - Nível de Encumbrance

### Barra de Pontos (sempre visível)
- Pontos totais configuráveis por campanha
- Contagem em tempo real: atributos, vantagens, desvantagens, perícias, magias
- Alerta visual quando pontos estouram (vermelho)
- Controle de dinheiro: inicial vs. gasto em equipamentos

### Compêndios (199 entradas no total)
| Compêndio      | Entradas |
|----------------|----------|
| Vantagens      | 39       |
| Desvantagens   | 38       |
| Perícias       | 49       |
| Magias         | 27       |
| Equipamentos   | 38       |
| Raças          | 8        |

### Vantagens & Desvantagens
- Arrastar do compêndio para a ficha
- Cálculo automático de pontos ao adicionar/remover
- Tags de categoria: físico, mental, social, exótico

### Perícias
- Atributo base configurável (ST/DX/IQ/HT/Per/Will)
- Dificuldade: Fácil (E), Médio (A), Difícil (H), Muito Difícil (VH)
- Nível relativo 1-4 → calcula pontos gastos e nível efetivo automaticamente
- Botão de rolagem 3d6 inline

### Magias
- Organizadas por Colégio
- Custo de mana, tempo de conjuração, duração, alcance
- Nível efetivo baseado em IQ com dificuldade VH

### Equipamentos
- Tipos: arma, armadura, escudo, miscelânea
- Custo desconta do dinheiro disponível automaticamente
- Peso somado para cálculo de Encumbrance
- DR soma automaticamente ao DR total do personagem quando equipado
- Controle de quantidade

### Sistema de Rolagem
- **3d6 roll-under** (padrão GURPS)
- Sucesso Crítico automático (total 3 ou 4)
- Falha Crítica automática (total 17+ se alvo < 16, ou 18)
- Exibe margem de sucesso/falha no chat
- Rolagem em qualquer atributo, perícia, magia ou esquiva

---

## ⚙️ Configurações da Campanha

Em **Configurações do Mundo → Configurações do Sistema:**
- **Pontos Padrão por Personagem** (padrão: 150)
- **Dinheiro Inicial** (padrão: $1.000)
- **Máximo de Pontos em Desvantagens** (padrão: 75)

---

## 📐 Custos de Pontos (referência rápida)

| Atributo/Recurso     | Custo por ponto |
|----------------------|-----------------|
| ST ou HT             | 10 pts          |
| DX ou IQ             | 20 pts          |
| Bônus HP             | 2 pts           |
| Bônus FP             | 3 pts           |
| Bônus Vontade/Per    | 5 pts cada      |
| Bônus Velocidade     | 5 pts / +0,25   |
| Bônus Movimento      | 5 pts           |
| Perícia Fácil        | 1/2/4/8 pts     |
| Perícia Médio        | 2/4/8/16 pts    |
| Perícia Difícil      | 4/8/12/16 pts   |
| Perícia Muito Difícil| 8/12/16/20 pts  |

---

## 🔧 Compatibilidade

- Foundry VTT **v11** e **v12**
- Testado em Chrome, Firefox e Electron (app desktop)

---

## 📁 Estrutura de Arquivos

```
gurps4e-sistema/
├── system.json          ← Manifesto do sistema
├── template.json        ← Schema de dados
├── lang/
│   └── pt-BR.json       ← Localização em português
├── scripts/
│   ├── main.mjs         ← Ponto de entrada
│   ├── actor.mjs        ← Lógica do personagem + cálculos
│   ├── actor-sheet.mjs  ← Interface da ficha
│   ├── item.mjs         ← Lógica dos itens
│   ├── item-sheet.mjs   ← Interface dos itens
│   └── config.mjs       ← Constantes e tabelas GURPS
├── styles/
│   └── gurps4e.css      ← Visual temático medieval
├── templates/
│   ├── actor/sheet.html ← Ficha do personagem
│   ├── item/sheet.html  ← Ficha de item
│   └── chat/
│       ├── roll.html    ← Card de rolagem
│       └── item-card.html
└── packs/               ← Compêndios (199 entradas)
    ├── vantagens.db
    ├── desvantagens.db
    ├── pericias.db
    ├── magias.db
    ├── equipamentos.db
    └── racas.db
```

---

## ⚠️ Aviso Legal

GURPS é marca registrada de Steve Jackson Games. Este sistema é um projeto de fãs sem fins lucrativos para uso pessoal com Foundry VTT.
