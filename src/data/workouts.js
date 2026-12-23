export const WORKOUTS = {
  A: {
    id: 'A',
    title: 'Treino A',
    subtitle: 'Pernas, Core e Empurrar',
    exercises: [
      {
        id: 'a1',
        name: 'Cadeira Invisível na Parede',
        type: 'isometric',
        sets: 4,
        targetSeconds: 30,
        targetLabel: '25 a 45s',
        restSeconds: 60,
        instructions:
          'Costas totalmente encostadas na parede, coxas paralelas ao chão (90°). Respire o tempo todo. Quando passar de 45s fácil, apoie os 2 halteres de 5 kg nas coxas ou a mochila.',
      },
      {
        id: 'a2',
        name: 'Panturrilha no Chão',
        type: 'isometric',
        sets: 4,
        targetSeconds: 25,
        targetLabel: '20 a 30s (cada perna)',
        restSeconds: 60,
        instructions:
          'Em pé no chão plano, mão na parede para equilibrar e 1 halter de 5 kg na outra mão. Suba na ponta de um pé, desça apenas 2 cm (sem tocar o calcanhar no chão) e segure imóvel.',
      },
      {
        id: 'a3',
        name: 'Empurrar o Batente da Porta',
        type: 'isometric',
        sets: 4,
        targetSeconds: 20,
        targetLabel: '20s',
        restSeconds: 60,
        instructions:
          'Mãos na altura do peito no batente da porta. Empurre com força constante (esforço 7/10) como se quisesse mover a parede, sem prender a respiração.',
      },
      {
        id: 'a4',
        name: 'Flexão de Braço',
        type: 'dynamic',
        sets: 4,
        targetLabel: '8 a 15 reps',
        restSeconds: 60,
        instructions:
          'Corpo reto, desça o peito até quase tocar o chão e suba controlando. Se estiver difícil, apoie as mãos em um sofá ou bancada elevada.',
      },
      {
        id: 'a5',
        name: 'Afundo (Passada) com Halteres',
        type: 'dynamic',
        sets: 3,
        targetLabel: '10 reps (cada perna)',
        restSeconds: 60,
        instructions:
          'Um halter de 5 kg em cada mão. Dê um passo à frente e flexione os joelhos até o de trás quase encostar no chão. Troque de perna.',
      },
      {
        id: 'a6',
        name: 'Desenvolvimento de Ombros',
        type: 'dynamic',
        sets: 3,
        targetLabel: '10 a 12 reps',
        restSeconds: 60,
        instructions:
          'Em pé, abdômen firme. Empurre os halteres de 5 kg da altura das orelhas até estender os braços acima da cabeça. Desça devagar.',
      },
      {
        id: 'a7',
        name: 'Prancha Abdominal',
        type: 'isometric',
        sets: 3,
        targetSeconds: 35,
        targetLabel: '30 a 45s',
        restSeconds: 60,
        instructions:
          'Apoio nos antebraços e pontas dos pés, corpo formando uma linha reta. Contraia abdômen e glúteos para não deixar o quadril cair.',
      },
    ],
  },
  B: {
    id: 'B',
    title: 'Treino B',
    subtitle: 'Costas, Pegada, Posterior e Braços',
    exercises: [
      {
        id: 'b1',
        name: 'Suspensão na Barra',
        type: 'isometric',
        sets: 4,
        targetSeconds: 25,
        targetLabel: '20 a 30s',
        restSeconds: 60,
        instructions:
          'Segure firme na barra com braços estendidos e corpo pendurado sem balançar. Sem barra? Puxe as laterais do batente da porta inclinando o tronco para trás por 25s.',
      },
      {
        id: 'b2',
        name: 'Terra Isométrico na Toalha',
        type: 'isometric',
        sets: 4,
        targetSeconds: 20,
        targetLabel: '20s',
        restSeconds: 60,
        instructions:
          'Pise no meio de uma toalha firme, segure as pontas, costas retas e peito erguido. Puxe para cima com esforço 7/10 como se quisesse arrancar o chão.',
      },
      {
        id: 'b3',
        name: 'Remada Curvada com Halteres',
        type: 'dynamic',
        sets: 4,
        targetLabel: '12 a 15 reps',
        restSeconds: 60,
        instructions:
          'Tronco inclinado com coluna reta. Puxe os dois halteres de 5 kg em direção à cintura, levando os cotovelos para trás e apertando as costas.',
      },
      {
        id: 'b4',
        name: 'Elevação Pélvica',
        type: 'dynamic',
        sets: 3,
        targetLabel: '15 reps',
        restSeconds: 60,
        instructions:
          'Deitado com joelhos dobrados e os 2 halteres (ou mochila) apoiados sobre o quadril. Empurre o quadril para o alto contraindo bem os glúteos.',
      },
      {
        id: 'b5',
        name: 'Elevação Lateral',
        type: 'dynamic',
        sets: 3,
        targetLabel: '12 a 15 reps',
        restSeconds: 60,
        instructions:
          'Em pé, levante os halteres de 5 kg para os lados até a altura dos ombros, sem dar impulso com o tronco. Desça devagar.',
      },
      {
        id: 'b6',
        name: 'Rosca Bíceps (Supersérie)',
        type: 'dynamic',
        sets: 3,
        targetLabel: '12 reps',
        restSeconds: 0,
        instructions:
          'Em pé, cotovelos colados ao tronco. Flexione os braços trazendo os halteres até os ombros. Faça o Tríceps Testa logo em seguida sem descansar.',
      },
      {
        id: 'b7',
        name: 'Tríceps Testa no Chão (Supersérie)',
        type: 'dynamic',
        sets: 3,
        targetLabel: '12 reps',
        restSeconds: 60,
        instructions:
          'Deitado no chão, braços estendidos para o alto. Dobre apenas os antebraços descendo os halteres ao lado da testa e estenda novamente.',
      },
    ],
  },
}

export const CYCLE_PHASES = [
  { weeks: '1–4', name: 'Adaptação Neural', color: '#2563EB' },
  { weeks: '5–8', name: 'Consolidação Muscular', color: '#10B981' },
  { weeks: '9–12', name: 'Remodelação dos Tendões', color: '#F59E0B' },
]
