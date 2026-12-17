# 🏋️ IsoHome

<h3 align="center">Um aplicativo mobile para gerenciamento e acompanhamento de treinos isométricos.</h3>

<p align="center">
<img src="https://img.shields.io/badge/STATUS-CONCLUÍDO-success?style=for-the-badge" alt="Status"/>
<img src="https://img.shields.io/badge/React_Native-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native"/>
<img src="https://img.shields.io/badge/Expo-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo"/>
<img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite"/>
</p>

<p align="center">
<a href="#sobre-o-projeto">📖 Sobre</a> •
<a href="#funcionalidades">⚙️ Funcionalidades</a> •
<a href="#tecnologias">🛠 Tecnologias</a> •
<a href="#arquitetura">🏗 Arquitetura</a> •
<a href="#demonstração">📱 Demonstração</a> •
<a href="#autor">👨‍💻 Autor</a>
</p>

---

## 📖 Sobre o projeto

O **IsoHome** é um aplicativo mobile desenvolvido para facilitar o gerenciamento e acompanhamento de treinos isométricos, permitindo organizar exercícios, controlar séries e monitorar os períodos de execução e descanso.

A aplicação oferece uma experiência voltada à praticidade, com cronômetros integrados, acompanhamento do progresso das sessões e registro do histórico de atividades.

Um dos principais objetivos do projeto é proporcionar uma experiência offline, utilizando armazenamento local com SQLite para manter os dados dos treinos diretamente no dispositivo.

O projeto também foi desenvolvido com foco no aprofundamento de conhecimentos em desenvolvimento mobile, explorando React Native, Expo, persistência de dados e interações nativas.

---

## ⚙️ Funcionalidades

### 🏋️ Gerenciamento de treinos

Organização das rotinas de treinamento em Treino A e Treino B, permitindo acompanhar os exercícios e suas respectivas séries durante cada sessão.

### ⏱️ Cronômetros por exercício

Temporizadores integrados para acompanhar o tempo de execução dos exercícios isométricos, facilitando o controle da duração de cada atividade.

### 🔄 Controle de séries e descanso

Marcação de séries concluídas, atualização do progresso da sessão e acionamento automático do cronômetro de descanso após a conclusão de uma série.

### 📳 Feedback tátil

Integração com Expo Haptics para fornecer respostas táteis durante as interações com os cronômetros, melhorando a experiência de utilização.

### 📊 Histórico de atividades

Registro das sessões concluídas, permitindo consultar o histórico de treinos e acompanhar as atividades realizadas.

### 💾 Armazenamento offline

Persistência local utilizando SQLite, permitindo armazenar informações sobre os treinos, sessões concluídas, semana atual e próximo treino sugerido sem depender de uma conexão com a internet.

### 📱 Interface mobile

Interface desenvolvida com foco na utilização em dispositivos móveis, priorizando praticidade, organização das informações e facilidade de interação durante os exercícios.

---

## 📱 Demonstração

<table align="center">
  <tr>
    <th align="center">Tela principal</th>
    <th align="center">Cronômetro</th>
    <th align="center">Histórico</th>
  </tr>
  <tr>
    <td align="center">
      <img src="./docs/screenshots/home.jpg" width="220" alt="Tela principal do IsoHome"/>
    </td>
    <td align="center">
      <img src="./docs/screenshots/timer.jpg" width="220" alt="Cronômetro do IsoHome"/>
    </td>
    <td align="center">
      <img src="./docs/screenshots/history.jpg" width="220" alt="Histórico de treinos do IsoHome"/>
    </td>
  </tr>
</table>

---

## 🛠 Tecnologias

### Front-End / Mobile

- [React Native](https://reactnative.dev/)
- [Expo](https://expo.dev/)

### Banco de dados

- [Expo SQLite](https://docs.expo.dev/versions/latest/sdk/sqlite/)

### Recursos e bibliotecas

- [Expo Haptics](https://docs.expo.dev/versions/latest/sdk/haptics/)
- [Lucide React Native](https://lucide.dev/)
- [React Native SVG](https://github.com/software-mansion/react-native-svg)

### Build e distribuição

- [EAS Build](https://docs.expo.dev/build/introduction/)

---

## 🏗 Arquitetura

O IsoHome utiliza React Native em conjunto com o ecossistema Expo para desenvolver uma aplicação mobile com armazenamento local.

A estrutura da aplicação envolve os seguintes componentes:

- **Interface:** responsável pela apresentação das telas e interação com o usuário.
- **Lógica da aplicação:** responsável pelo gerenciamento dos treinos, séries, cronômetros e progresso das sessões.
- **Banco de dados local:** responsável pela persistência das informações utilizando SQLite.
- **Recursos nativos:** integração com funcionalidades do dispositivo, como feedback tátil.

O armazenamento local permite que os principais recursos do aplicativo funcionem sem depender de serviços externos ou APIs.

---

## 🚀 Build Android

O projeto utiliza EAS Build para gerar versões instaláveis do aplicativo Android.

Para gerar um APK utilizando o perfil `preview`:

```bash
npx eas-cli@latest build -p android --profile preview
```

---

## 👨‍💻 Autor

**Davi Ferreira**

Desenvolvedor responsável pela idealização e desenvolvimento do IsoHome.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Davi_Ferreira-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/davirobertoferreira/)

[![Gmail](https://img.shields.io/badge/Gmail-Contato-D14836?style=for-the-badge&logo=gmail&logoColor=white)](mailto:davi2580vege@gmail.com)

---

<p align="center">
  Desenvolvido por <strong>Davi Ferreira</strong> 👋
  <br>
  <sub>IsoHome — Organização e acompanhamento de treinos em qualquer lugar.</sub>
</p>