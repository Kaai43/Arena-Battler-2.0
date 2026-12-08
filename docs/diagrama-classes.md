# Diagrama de Classes — Arena de Batalha 2.0

Diagrama fiel à arquitetura final unificada (`src/models`, `src/engine`, `src/errors` separados de `src/ui`).

```mermaid
classDiagram
    class Personagem {
        <<abstract>>
        -_id: string
        -_nome: string
        -_vida: number
        -_vidaMaxima: number
        -_ataque: number
        -_defesa: number
        -_aceleracao: number
        -_escudo: number
        -_ouro: number
        -_rendaDiaria: number
        -_veneno: number
        -_queimadura: number
        -_furia: number
        -_skillsIds: string[]
        +calcularDano() number
        +atacar(alvo: Personagem) number
        +receberDano(valor: number, ignorarDefesa?: boolean) number
        +curar(valor: number) number
        +ganharOuro(valor: number) void
        +gastarOuro(valor: number) void
        +toSnapshot(itens) SnapshotPersonagem
    }

    class Barbaro {
        -_multiplicadorFuria: number
        -_furiaAcumulada: number
        +receberDano() number
        +calcularDano() number
    }
    class Paladino {
        -_reducaoDanoPercentual: number
        +receberDano() number
        +converterOuroEmEscudo(custo) number
        +converterOuroEmVidaMaxima(custo) number
    }
    class Arqueiro {
        -_chanceCritico: number
        -_contadorDisparos: number
        +atacar(alvo) number
    }
    class Alquimista {
        -_municao: number
        -_municaoMaxima: number
        +lancarPocao(alvo, tipo) number
        +recarregarMunicao(extra?) void
    }
    class Invocador {
        -_criaturas: CriaturaAuxiliar[]
        +invocarCriatura(nome, poder?) boolean
        +calcularDano() number
    }
    class Vampiro {
        -_taxaRouboVida: number
        -_overhealMaximoEscudo: number
        +atacar(alvo) number
    }
    class InimigoPvE {
        <<abstract>>
        -_dificuldade: DificuldadePvE
        -_ordemDificuldade: number
        -_recompensaOuro: number
    }

    Personagem <|-- Barbaro
    Personagem <|-- Paladino
    Personagem <|-- Arqueiro
    Personagem <|-- Alquimista
    Personagem <|-- Invocador
    Personagem <|-- Vampiro
    Personagem <|-- InimigoPvE
    InimigoPvE <|-- SlimeErrante
    InimigoPvE <|-- GoblinSaqueador
    InimigoPvE <|-- CavaleiroSombrio
    InimigoPvE <|-- DragaoDaArena

    class Item {
        -_id: string
        -_nome: string
        -_classe: ClasseItem
        -_raridade: Raridade
        -_tamanhoEspacos: 1 | 2 | 3
        -_encantamento: EncantamentoItem
        +valorVenda: number
        +promoverRaridade() boolean
        +aplicarEncantamento(enc) void
    }

    class SkillPassiva {
        -_id: string
        -_nome: string
        -_raridade: Raridade
        -_gatilho: GatilhoSkill
        -_icone: string
        +promoverRaridade() boolean
    }

    class Tabuleiro {
        -_capacidadeEspacos: number
        -_itens: ItemNoTabuleiro[]
        -_inventarioBau: ItemNoBau[]
        -_skills: SkillPassiva[]
        +adquirirItem(item) ResultadoAquisicaoItem
        +venderItem(id, personagem, opcoes) ResultadoVendaItem
        +moverItemPara(id, pos) boolean
        +moverParaBau(id) ItemNoBau
    }

    class ModoBatalha {
        <<abstract>>
        -_nome: string
        -_logBatalha: string[]
        -_turnoAtual: number
        -_motorTicks: MotorBatalhaTicks
        +iniciarBatalha()* void
        +executarTurno()* void
        +avancarTick(delta) ResultadoTick
        +verificarVencedor()* Personagem
    }

    class ModoDuelo
    class ModoArenaFantasmas {
        +sortearFantasmaOponente() SnapshotPersonagem
        +exportarCodigoFantasma(snap) string
        +importarCodigoFantasma(cod) SnapshotPersonagem
    }
    class ModoSobrevivencia {
        +obterRankingLocal() EntradaRankingSobrevivencia[]
        +registrarNoRankingLocal(entrada)
    }

    ModoBatalha <|-- ModoDuelo
    ModoBatalha <|-- ModoArenaFantasmas
    ModoBatalha <|-- ModoSobrevivencia

    class MotorBatalhaTicks {
        -_ladoJogador: EstadoLadoCombate
        -_ladoInimigo: EstadoLadoCombate
        -_periodo: PeriodoCombate
        -_tempestadeAtiva: boolean
        +avancarTick(delta) ResultadoTick
        +verificarVencedor() Personagem
    }

    class Encontro {
        <<abstract>>
        -_id: string
        -_titulo: string
        -_categoria: CategoriaEncontro
        +obterEtiquetaRodape()* string
    }
    Encontro <|-- EncontroLojista
    Encontro <|-- EncontroEvento
    Encontro <|-- EncontroCombate

    class Error
    Error <|-- OuroInsuficienteError
    Error <|-- InventarioCheioError
    Error <|-- JogadorDuplicadoError
    Error <|-- JogadorNaoEncontradoError
    Error <|-- JogadorDerrotadoError
    Error <|-- BatalhaInvalidaError
    Error <|-- EnergiaInsuficienteError
    Error <|-- MunicaoInsuficienteError
    Error <|-- FantasmaInvalidoError

    ModoBatalha --> MotorBatalhaTicks : orquestra
    MotorBatalhaTicks --> Personagem : combate
    MotorBatalhaTicks --> Item : dispara recargas
    MotorBatalhaTicks --> SkillPassiva : dispara gatilhos
    Tabuleiro o-- Item : equipa e guarda
    Tabuleiro o-- SkillPassiva : medalhões
    Personagem ..> Item : snapshot
```
