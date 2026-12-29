# 🏋️ IsoHome

<h3 align="center">Um aplicativo mobile para gerenciamento e acompanhamento de treinos isométricos.</h3>

<p align="center">
<img src="https://img.shields.io/badge/STATUS-CONCLU%C3%8DDO-success?style=for-the-badge" alt="Status"/>
<a href="https://github.com/Dferreiraz/isohome-app/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Dferreiraz/isohome-app/ci.yml?style=for-the-badge&label=CI" alt="CI"/></a>
<a href="./LICENSE"><img src="https://img.shields.io/badge/LICEN%C3%87A-MIT-success?style=for-the-badge" alt="Licença MIT"/></a>
<img src="https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native"/>
<img src="https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo"/>
<img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite"/>
</p>

<p align="center">
<a href="https://github.com/Dferreiraz/isohome-app/releases/latest"><img src="https://img.shields.io/badge/Download-APK-3DDC84?style=for-the-badge&logo=android&logoColor=white" alt="Download APK"/></a>
</p>

<p align="center">
<a href="#sobre-o-projeto">📖 Sobre</a> •
<a href="#funcionalidades">⚙️ Funcionalidades</a> •
<a href="#tecnologias">🛠 Tecnologias</a> •
<a href="#arquitetura">🏗 Arquitetura</a> •
<a href="#demonstração">📱 Demonstração</a> •
<a href="#instalação-e-execução-local">🚀 Instalação</a> •
<a href="#autor">👨‍💻 Autor</a>
</p>

---

## 📖 Sobre o projeto

O **IsoHome** é um aplicativo mobile desenvolvido para facilitar o gerenciamento e acompanhamento de treinos isométricos, permitindo organizar exercícios, controlar séries e monitorar os períodos de execução e descanso.

A aplicação oferece uma experiência voltada à praticidade, com cronômetros integrados, acompanhamento do progresso das sessões e registro do histórico de atividades.

O app segue uma arquitetura **offline-first**: todos os dados de treino são gravados primeiro no **SQLite local** do dispositivo, e uma fila de sincronização envia as sessões pendentes para a **isohome-api** quando houver conexão. Ou seja, o treino funciona sem internet; a API é usada apenas para sincronizar o histórico entre dispositivos.

O projeto também foi desenvolvido com foco no aprofundamento de conhecimentos em desenvolvimento mobile, explorando React Native, Expo, persistência de dados e interações nativas.

---

## ⚙️ Funcionalidades

### 🏋️ Gerenciamento de fichas de treino

Organização das rotinas em **fichas personalizáveis** — como _Treino A_, _Treino B_ ou _Peito e Tríceps_ — com seletor rápido no topo da Home e gerenciador completo para criar, editar, duplicar e arquivar fichas, além de adicionar, remover e reordenar exercícios com séries e repetições/tempo próprios. O ciclo de 12 semanas dividido em fases continua disponível.

### 👋 Onboarding sem login

Na primeira abertura o app pergunta apenas “Como quer ser chamado?” (opcional) e oferece **Criar meu primeiro treino** ou **Usar modelo pronto (Treino A/B em casa)**. Nenhuma conta é exigida; usuários com dados da v1.3 são migrados automaticamente e já entram com as fichas padrão.

### 🔐 Conta opcional (e-mail + senha via JWT)

A autenticação é totalmente opcional: o app funciona offline e sem cadastro. Quem quiser pode entrar ou criar conta pelo modal de conta; o token JWT fica guardado no armazenamento seguro do dispositivo (`expo-secure-store`) e é enviado em `Authorization: Bearer <token>`, sem cookies. Se o token expirar (`401`), a sessão é limpa sem afetar os dados locais do SQLite.

### ⏱️ Cronômetros por exercício

Temporizadores integrados para acompanhar o tempo de execução dos exercícios isométricos, facilitando o controle da duração de cada atividade.

### 🔄 Controle de séries e descanso

Marcação de séries concluídas, atualização do progresso da sessão e acionamento automático do cronômetro de descanso após a conclusão de uma série.

- Controles rápidos de **+15s**, **+30s** e **Pular** na barra de descanso.
- Seletor de descanso padrão (**30s / 60s / 90s / 120s**) persistido localmente.

### 🔔 Som e feedback tátil

Aviso sonoro curto (`expo-audio`) e vibração (`expo-haptics`) ao final das contagens, com opção de **mutar o som** que fica salva no SQLite.

### 📊 Métricas por série

Registro opcional de **carga (kg)**, **repetições** ou **tempo sustentado (s)** ao concluir cada série, sem atrapalhar a marcação rápida com um toque.

### ⏳ Duração real da sessão

Cronômetro discreto que inicia quando a primeira série é marcada (ou o primeiro timer começa) e salva a duração real do treino ao finalizar.

### 📅 Histórico de atividades

Registro das sessões concluídas com duração, número de séries e um **calendário mensal** que destaca os dias em que houve treino. Cada sessão do histórico é clicável e abre um detalhamento com data, semana, duração e as séries registradas (carga, repetições e tempo sustentado). O detalhe é lido primeiro do SQLite local e, se estiver incompleto e houver conexão, usa `GET /api/workouts/:id` como fallback.

### 📈 Progressão visual por exercício

Cada exercício do treino tem a ação **Ver progressão**, que mostra um resumo de recordes pessoais (PR) — maior carga, mais repetições e maior tempo sustentado — e uma lista cronológica de sessões com barras proporcionais de evolução. Tudo com componentes leves do React Native, sem bibliotecas de gráficos.

### 🧩 Catálogo de exercícios (CRUD)

Gerenciador completo para buscar, criar, editar e arquivar exercícios, com nome, grupo muscular, equipamento, séries padrão, repetições ou tempo, tipo isométrico e observações. Os exercícios base já vêm semeados a partir de `src/data/workouts.js`.

### 🔁 Alternativas e progressão de carga

- Cada exercício pode ter alternativas cadastradas e trocadas durante a sessão, preservando as séries já registradas.
- O card exibe discretamente o último registro do exercício (ex.: `Último: 12 kg × 10`, `Último: 45s`), lido primeiro do SQLite local e complementado pela API quando há conexão.

### 💾 Armazenamento offline

Persistência local utilizando SQLite, armazenando fichas (`routines`/`routine_exercises`), sessões concluídas, semana atual, nome de exibição, estado do onboarding, ficha ativa e preferências do usuário sem depender de conexão.

### 📱 Interface mobile

Interface dark desenvolvida com foco na utilização em dispositivos móveis, priorizando praticidade, organização das informações e facilidade de interação durante os exercícios.

---

## 🆕 Novidades da v1.4.0

- **Onboarding sem login obrigatório:** campo opcional “Como quer ser chamado?”, criação do primeiro treino customizado, modelo pronto com Treino A/B e atalho discreto para quem já tem conta.
- **Fichas customizáveis:** novo banco local (`routines` e `routine_exercises`), seletor de ficha ativa no topo da Home e gerenciador para criar, editar, duplicar, arquivar, reordenar exercícios e recarregar o modelo padrão a qualquer momento.
- **Migração segura da v1.3.0:** quem já tinha sessões ou exercícios salvos recebe automaticamente as fichas Treino A e Treino B e não volta ao onboarding.
- **Conta/backup opcional via JWT:** cadastro/login por e-mail e senha, token em `expo-secure-store`, envio de `Authorization: Bearer <token>` em todas as requisições (sem cookies), API de `/api/auth/*` e `/api/routines`, e limpeza de sessão em `401` sem perda de dados locais.
- **Testes:** nova suíte unitária para validação, ordenação, modelo padrão e helpers de sessão de fichas em `src/utils/routine.js`.

---

## 🆕 Novidades da v1.3.0

- **Detalhe da sessão no histórico:** toque em uma sessão para abrir data, semana, duração e a lista de exercícios com cada série (`set_number`, carga, repetições e tempo). Leitura offline-first no SQLite com fallback em `GET /api/workouts/:id`.
- **Progressão visual por exercício:** botão **Ver progressão** em cada card, com lista cronológica e barras proporcionais de carga, tempo sustentado ou repetições.
- **Recordes pessoais (PR):** resumo de maior carga, mais repetições e maior tempo por exercício.
- **Testes:** novas suítes unitárias para detalhe de sessão, cálculo de PR e progressão.

---

## 📱 Demonstração

<p align="center">
  <img src="./docs/screenshots/demo.gif" width="260" alt="Demonstração das interações do IsoHome"/>
</p>

<table align="center">
  <tr>
    <th align="center">Tela principal</th>
    <th align="center">Cronômetro</th>
    <th align="center">Histórico</th>
  </tr>
  <tr>
    <td align="center">
      <img src="./docs/screenshots/home.jpeg" width="220" alt="Tela principal do IsoHome"/>
    </td>
    <td align="center">
      <img src="./docs/screenshots/timer.jpeg" width="220" alt="Cronômetro do IsoHome"/>
    </td>
    <td align="center">
      <img src="./docs/screenshots/history.jpeg" width="220" alt="Histórico de treinos do IsoHome"/>
    </td>
  </tr>
</table>

> As capturas são atualizadas a cada versão do app. Para uma prévia rápida das interações, rode o projeto localmente com `npx expo start`.

### 🔄 Atualizações OTA (EAS Update)

O app usa `expo-updates` + EAS Update para receber atualizações de JavaScript e interface **sem precisar reinstalar o APK**. Ao abrir o app, a atualização é baixada em segundo plano e aplicada na próxima inicialização.

- `runtimeVersion` usa a política `appVersion`: uma atualização só é entregue a builds com a mesma versão do app.
- O perfil `preview` do EAS usa o canal `preview` (branch `preview`) e o `production` usa o canal `production` (branch `production`).
- O workflow [`.github/workflows/eas-update.yml`](./.github/workflows/eas-update.yml) publica automaticamente atualizações nas branches `production` e `preview` a cada push na `main` (exceto commits apenas de documentação/tooling), para que tanto builds de produção quanto APKs gerados com `--profile preview` recebam OTA.

> ⚠️ **Build nativo necessário:** a v1.4.0 muda o `runtimeVersion` para `1.4.0` e adiciona o módulo nativo `expo-secure-store`. Um APK da v1.3 não recebe OTA da linha 1.4; após o bump, gere um novo build com EAS Build (`npx eas-cli@latest build -p android --profile preview` ou `production`) e publique a atualização correspondente.

---

## 👀 Social Preview

Para configurar a imagem de preview do repositório no GitHub, use um banner de **1280×640 px**. As instruções e a recomendação estão em [`docs/social-preview.md`](./docs/social-preview.md).

---

## 🛠 Tecnologias

### Front-End / Mobile

- [React Native](https://reactnative.dev/)
- [React](https://react.dev/)
- [Expo](https://expo.dev/) (SDK 58)

### Banco de dados

- [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/)

### Recursos e bibliotecas

- [Expo Audio](https://docs.expo.dev/versions/latest/sdk/audio/)
- [Expo Haptics](https://docs.expo.dev/versions/latest/sdk/haptics/)
- [Expo Updates](https://docs.expo.dev/versions/latest/sdk/updates/)
- [Expo Secure Store](https://docs.expo.dev/versions/latest/sdk/securestore/) (token JWT)
- [React Native Safe Area Context](https://docs.expo.dev/versions/latest/sdk/safe-area-context/)
- [Lucide React Native](https://lucide.dev/)
- [React Native SVG](https://github.com/software-mansion/react-native-svg)

### Qualidade

- [ESLint](https://eslint.org/) com [`eslint-config-expo`](https://docs.expo.dev/guides/using-eslint/)
- [Prettier](https://prettier.io/)
- [Node Test Runner](https://nodejs.org/api/test.html)
- [GitHub Actions](./.github/workflows/ci.yml)

### Build e distribuição

- [EAS Build](https://docs.expo.dev/build/introduction/)

---

## 🏗 Arquitetura

```
isohome-app/
├── App.js                     # Tela principal e orquestração da sessão
├── src/
│   ├── components/            # ExerciseCard, Timer, modais de histórico, progressão, fichas, onboarding e conta
│   ├── data/                  # Definição dos treinos A/B e fases do ciclo
│   ├── hooks/                 # sessão, preferências, progressão, feedback e autenticação (useAuth)
│   ├── services/              # database (SQLite), db/ (repositórios), authStorage, api, sync
│   ├── theme/                 # Paleta de cores dark
│   └── utils/                 # Formatação, calendário, fichas (routine), detalhe de sessão, PR e métricas
├── tests/                     # Testes unitários dos utilitários
├── docs/screenshots/          # Capturas usadas no README
└── assets/                    # Ícones e sons locais
```

### Fluxo offline-first

1. A UI grava séries e métricas no estado local.
2. Ao finalizar, `src/services/database.js` persiste a sessão em `workout_sessions` e as séries em `set_logs` no SQLite.
3. `src/services/sync.js` busca sessões sem `remote_id` (fila local) e envia para `POST /api/workouts` via `src/services/api.js`.
4. Quando a API responde, a sessão é marcada com `remote_id` e `synced_at`, saindo da fila.
5. O catálogo de exercícios e suas alternativas ficam em `exercises`/`exercise_alternatives`; mutações locais são empurradas de forma best-effort para `/api/exercises` e `/api/exercises/:id/alternatives`, e o último registro é consultado em `/api/exercises/:id/last` quando há conexão.
6. O detalhe de uma sessão do histórico é montado a partir de `workout_sessions` + `set_logs` no SQLite; apenas se faltarem séries locais e houver `remote_id`, o app tenta `GET /api/workouts/:id` como fallback silencioso.
7. A progressão por exercício agrega o histórico local de `set_logs` em sessões cronológicas, calcula PRs e barras proporcionais em funções puras de `src/utils/`.
8. As fichas ficam em `routines`/`routine_exercises`; mutações locais são empurradas de forma best-effort para `/api/routines` e `/api/routines/:id/exercises`. A sessão ativa usa os exercícios da ficha selecionada em `app_state.active_routine_id`.
9. Quando há token JWT salvo em `expo-secure-store`, `src/services/api.js` envia `Authorization: Bearer <token>` em todas as requisições com `credentials: 'omit'`. Um `401` limpa apenas a sessão; o SQLite local permanece intacto e o app continua funcionando sem conta.

Se a API estiver indisponível, os dados permanecem no dispositivo e a sincronização é tentada novamente na próxima abertura do app.

### Modelo de dados local

- `app_state`: semana atual, último treino, preferência de som, descanso padrão, `display_name`, `onboarding_completed` e `active_routine_id`.
- `workout_sessions`: sessão concluída, duração, cliente e estado de sincronização.
- `set_logs`: séries concluídas com carga, repetições e tempo sustentado opcionais.
- `exercises` / `exercise_alternatives`: catálogo local de exercícios e alternativas.
- `routines` / `routine_exercises`: fichas de treino, ordem dos exercícios, séries e repetições ou tempo por exercício.

---

## 🚀 Instalação e Execução Local

### 📲 Download do APK (v1.4.0)

Baixe o APK v1.4.0 diretamente pelo EAS Build: [Download do APK v1.4.0](https://expo.dev/accounts/dferreiradev/projects/isohomeapp/builds/7ffe5d5f-88ef-4b8d-8a28-520e0cf7a3a6).

### Pré-requisitos

- [Node.js](https://nodejs.org/) **>= 20**
- npm
- [Expo Go](https://expo.dev/go) no celular ou um development build
- Opcional: Android Studio / Xcode para builds nativos

### Passos

```bash
# 1. Clone o repositório
git clone https://github.com/Dferreiraz/isohome-app.git
cd isohome-app

# 2. Instale as dependências
npm install

# 3. Configure as variáveis de ambiente
cp .env.example .env
# No Windows (PowerShell): Copy-Item .env.example .env

# 4. Inicie o Expo
npx expo start
```

Escaneie o QR code com o Expo Go (Android) ou com a câmera (iOS) e o app abrirá no dispositivo.

> O app funciona offline sem a API configurada; a URL só é necessária para sincronizar o histórico.

---

## 🔐 Variáveis de Ambiente

As variáveis são lidas em tempo de build pelo Expo. Use o arquivo `.env` (não versionado) baseado em [`.env.example`](./.env.example).

| Variável              | Obrigatória | Padrão                             | Descrição                                                    |
| --------------------- | ----------- | ---------------------------------- | ------------------------------------------------------------ |
| `EXPO_PUBLIC_API_URL` | Não         | `https://isohome-api.onrender.com` | URL base da isohome-api usada na sincronização do histórico. |

```env
EXPO_PUBLIC_API_URL=https://isohome-api.onrender.com
```

> Nunca versione o `.env`. Ele já está coberto pelo `.gitignore`.

---

## ✅ Qualidade e Testes

| Comando                | Descrição                                               |
| ---------------------- | ------------------------------------------------------- |
| `npm run lint`         | ESLint com `eslint-config-expo`                         |
| `npm run format`       | Formata o projeto com Prettier                          |
| `npm run format:check` | Verifica se o código está formatado                     |
| `npm test`             | Testes unitários dos utilitários com o Node Test Runner |

Os testes cobrem formatação de tempo/duração, geração do calendário mensal, normalização de métricas, CRUD/alternativas de exercícios, detalhe de sessão (local e remoto), cálculo de recordes pessoais (PR), progressão por exercício e utilitários de fichas (validação, ordenação, modelo padrão e montagem da sessão). O CI roda lint e testes em cada push e pull request para `main`.

---

## 📦 Build e Deploy

O projeto utiliza EAS Build para gerar versões instaláveis do aplicativo Android e EAS Update para distribuir atualizações OTA.

Para gerar um APK utilizando o perfil `preview`:

```bash
npx eas-cli@latest build -p android --profile preview
```

### OTA via GitHub Actions

O workflow `.github/workflows/eas-update.yml` roda a cada push na `main`: instala as dependências, roda lint e testes e publica atualizações com `eas update --branch production --auto --non-interactive` e `eas update --branch preview --auto --non-interactive`, mantendo os canais `production` e `preview` alinhados com as branches de mesmo nome.

Para habilitar, configure:

1. **`EXPO_TOKEN`** em _GitHub → Settings → Secrets and variables → Actions → New repository secret_. Gere o token em [expo.dev](https://expo.dev/) em _Access tokens_ (ou `npx eas-cli@latest whoami` para conferir a conta autenticada).
2. Opcional: **`EXPO_PUBLIC_API_URL`** como secret, caso queira sobrescrever a URL padrão da API no bundle OTA.

Depois do primeiro build com canal, confirme o vínculo canal → branch:

```bash
npx eas-cli@latest channel:edit preview --branch preview
npx eas-cli@latest channel:edit production --branch production
```

Para publicar manualmente:

```bash
# Produção
npx eas-cli@latest update --branch production --auto

# Preview (APKs internos com --profile preview)
npx eas-cli@latest update --branch preview --auto
```

---

## 🗺️ Roadmap

- [ ] Migrar o código para TypeScript (ou JSDoc tipado)
- [ ] Testes de componentes com Testing Library
- [ ] Testes E2E do fluxo principal com Maestro
- [ ] Link de demo pública (Expo Go / EAS preview)
- [x] Atualizações OTA com `expo-updates`
- [ ] Monitoramento de erros com Sentry

---

## 👨‍💻 Autor

**Davi Ferreira**

Desenvolvedor responsável pela idealização e desenvolvimento do IsoHome.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Davi_Ferreira-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/davirobertoferreira/)

[![Gmail](https://img.shields.io/badge/Gmail-Contato-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:davi2580vege@gmail.com)

---

## 📄 Licença

Distribuído sob a licença **MIT**. Veja [`LICENSE`](./LICENSE) para mais detalhes.

Copyright (c) 2026 Davi Ferreira.

---

<p align="center">
  Desenvolvido por <strong>Davi Ferreira</strong> 👋
  <br>
  <sub>IsoHome — Organização e acompanhamento de treinos em qualquer lugar.</sub>
</p>
