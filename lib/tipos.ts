// Modelos de ficha. Para mudar um campo ou criar um tipo, edite só este arquivo.
export type Tipo = { nome: string; plural: string; campos: Record<string, string> };

export const TIPOS: Record<string, Tipo> = {
  mundo: { nome: "Mundo", plural: "O Mundo", campos: {
    origem: "Origem", historia: "História", magia: "Magia", deuses: "Deuses e crenças", conflito: "Conflito central" } },
  regiao: { nome: "Região", plural: "Atlas", campos: {
    descricao: "Descrição", clima: "Clima", habitantes: "Habitantes", perigos: "Perigos",
    recursos: "Recursos", caminhos: "Caminhos para as vizinhas" } },
  faccao: { nome: "Facção", plural: "Povos e Facções", campos: {
    descricao: "Quem são", objetivo: "O que querem", lider: "Liderança", aliados: "Aliados",
    inimigos: "Inimigos", simbolo: "Símbolo" } },
  npc: { nome: "Personagem", plural: "Personagens", campos: {
    idade: "Idade", povo: "Povo", oficio: "Ofício", morada: "Onde vive", aparencia: "Aparência",
    fala: "Jeito de falar", desejo: "O que quer", medo: "Do que tem medo", gancho: "O que pede a um viajante" } },
  monstro: { nome: "Monstro", plural: "Bestiário", campos: {
    alcunha: "Como o povo chama", origem: "Origem", habitat: "Onde e quando aparece", aparencia: "Aparência",
    sinais: "Sinais de que está perto", comportamento: "Comportamento", perigo: "Perigo (1 a 5)", vida: "Vida",
    ataque: "Ataque", defesa: "Defesa", agilidade: "Agilidade", acoes: "Ações no turno",
    fraqueza: "Fraqueza", despojos: "Despojos" } },
  animal: { nome: "Animal", plural: "Fauna", campos: {
    habitat: "Onde vive", aparencia: "Aparência e tamanho", dieta: "Dieta", habitos: "Hábitos",
    temperamento: "Temperamento", utilidade: "Utilidade", raridade: "Raridade" } },
  item: { nome: "Item", plural: "Relíquias e Itens", campos: {
    descricao: "Descrição", origem: "Origem", efeito: "Efeito", onde: "Onde encontrar", raridade: "Raridade" } },
  evento: { nome: "Evento", plural: "Crônicas", campos: {
    epoca: "Quando", acontecimento: "O que aconteceu", causa: "Causa", consequencias: "Consequências" } },
  regra: { nome: "Regra", plural: "Leis de Exploração e Turno", campos: {
    categoria: "Categoria (exploração ou turno)", regra: "Como funciona", exemplo: "Exemplo" } },
};
