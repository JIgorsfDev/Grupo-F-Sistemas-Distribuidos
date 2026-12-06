
import {
    CONFIG,
    relatorioDesempenho
} from "./calculos.js";

let estudantes = [];
let disciplinas = [];
let matriculas = [];
let avaliacoes = [];
let notas = [];
let frequencias = [];

let registrosDesempenho = [];

const campoPesquisa = document.getElementById("campoPesquisa");
const filtroCurso = document.getElementById("filtroCurso");
const filtroSituacao = document.getElementById("filtroSituacao");

const listaEstudantes = document.getElementById("listaEstudantes");

const btnPesquisar = document.getElementById("btnPesquisar");
const btnLimpar = document.getElementById("btnLimpar");

const detalhesEstudante = document.getElementById("detalhesEstudante");

const painel = document.getElementById("painel");
const consulta = document.getElementById("consulta");

function formatarNumero(valor, casas = 2) {
    if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) {
        return "-";
    }

    return Number(valor).toFixed(casas).replace(".", ",");
}

function formatarPercentual(valor) {
    if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) {
        return "-";
    }

    return `${(Number(valor) * 100).toFixed(1).replace(".", ",")}%`;
}

function escaparHTML(valor) {
    return String(valor ?? "")
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
}

function obterNomeSituacao(situacao) {
    const situacoes = {
        APROVADO: "Aprovado",
        REPROVADO_MEDIA: "Reprovado por média",
        REPROVADO_FALTA: "Reprovado por falta",
        INCOMPLETO: "Incompleto"
    };

    return situacoes[situacao] ?? situacao ?? "-";
}

function criarBadgeSituacao(situacao) {
    const classe = {
        APROVADO: "aprovado",
        REPROVADO_MEDIA: "reprovado",
        REPROVADO_FALTA: "reprovado",
        INCOMPLETO: "incompleto"
    };

    return `
        <span class="badge-situacao ${classe[situacao] ?? ""}">
            ${escaparHTML(obterNomeSituacao(situacao))}
        </span>
    `;
}


// =====================================================
// CÁLCULOS DO DESEMPENHO POR DISCIPLINA
// =====================================================

function calcularDesempenhoDisciplinas() {
    return disciplinas.map(disciplina => {
        const registros = registrosDesempenho.filter(
            registro => registro.disciplinaCodigo === disciplina.codigo
        );

        const medias = registros
            .map(registro => registro.media)
            .filter(media => media !== null);

        const frequenciasValidas = registros
            .map(registro => registro.frequencia)
            .filter(valor => valor !== null);

        const aprovados = registros.filter(
            registro => registro.situacao === "APROVADO"
        ).length;

        const reprovadosMedia = registros.filter(
            registro => registro.situacao === "REPROVADO_MEDIA"
        ).length;

        const reprovadosFalta = registros.filter(
            registro => registro.situacao === "REPROVADO_FALTA"
        ).length;

        const incompletos = registros.filter(
            registro => registro.situacao === "INCOMPLETO"
        ).length;

        const mediaTurma = medias.length
            ? medias.reduce((soma, valor) => soma + valor, 0) / medias.length
            : null;

        const frequenciaMedia = frequenciasValidas.length
            ? frequenciasValidas.reduce((soma, valor) => soma + valor, 0)
                / frequenciasValidas.length
            : null;

        return {
            codigo: disciplina.codigo,
            nome: disciplina.nome,
            totalAlunos: registros.length,
            mediaTurma,
            maiorMedia: medias.length ? Math.max(...medias) : null,
            menorMedia: medias.length ? Math.min(...medias) : null,
            frequenciaMedia,
            aprovados,
            reprovadosMedia,
            reprovadosFalta,
            reprovados: reprovadosMedia + reprovadosFalta,
            incompletos
        };
    });
}


// =====================================================
// PAINEL GERAL
// =====================================================

function atualizarIndicadores() {
    const totalEstudantes = estudantes.length;

    const aprovados = registrosDesempenho.filter(
        registro => registro.situacao === "APROVADO"
    ).length;

    const reprovados = registrosDesempenho.filter(
        registro =>
            registro.situacao === "REPROVADO_MEDIA" ||
            registro.situacao === "REPROVADO_FALTA"
    ).length;

    const incompletos = registrosDesempenho.filter(
        registro => registro.situacao === "INCOMPLETO"
    ).length;

    document.getElementById("totalEstudantes").textContent =
        totalEstudantes;

    document.getElementById("estudantesAtivos").textContent =
        aprovados;

    document.getElementById("estudantesInativos").textContent =
        reprovados;

    // Atualiza os títulos dos indicadores já existentes.
    const tituloAprovados = document
        .getElementById("estudantesAtivos")
        ?.parentElement?.querySelector("h3");

    const tituloReprovados = document
        .getElementById("estudantesInativos")
        ?.parentElement?.querySelector("h3");

    if (tituloAprovados) tituloAprovados.textContent = "Matrículas aprovadas";
    if (tituloReprovados) tituloReprovados.textContent = "Matrículas reprovadas";

    // Adiciona indicadores complementares sem modificar o HTML original.
    const container = document.querySelector(".indicadores");

    if (container) {
        let cardDisciplinas = document.getElementById("cardTotalDisciplinas");
        let cardIncompletos = document.getElementById("cardIncompletos");

        if (!cardDisciplinas) {
            cardDisciplinas = document.createElement("div");
            cardDisciplinas.className = "card";
            cardDisciplinas.id = "cardTotalDisciplinas";
            cardDisciplinas.innerHTML = `
                <h3>Disciplinas</h3>
                <p id="totalDisciplinas">0</p>
            `;
            container.appendChild(cardDisciplinas);
        }

        if (!cardIncompletos) {
            cardIncompletos = document.createElement("div");
            cardIncompletos.className = "card";
            cardIncompletos.id = "cardIncompletos";
            cardIncompletos.innerHTML = `
                <h3>Matrículas incompletas</h3>
                <p id="totalIncompletos">0</p>
            `;
            container.appendChild(cardIncompletos);
        }

        document.getElementById("totalDisciplinas").textContent =
            disciplinas.length;

        document.getElementById("totalIncompletos").textContent =
            incompletos;
    }
}


// =====================================================
// ÁREA DE DESEMPENHO POR DISCIPLINA
// =====================================================

function montarAreaDisciplinas() {
    if (!consulta) return;

    let area = document.getElementById("desempenhoDisciplinas");

    if (!area) {
        area = document.createElement("div");
        area.id = "desempenhoDisciplinas";

        const pesquisa = consulta.querySelector(".pesquisa");

        if (pesquisa) {
            consulta.insertBefore(area, pesquisa);
        } else {
            consulta.prepend(area);
        }
    }

    const resultados = calcularDesempenhoDisciplinas();

    area.innerHTML = `
        <div class="secao-cabecalho">
            <h2>Desempenho por disciplina</h2>
            <p>Indicadores acadêmicos calculados a partir das notas e frequências.</p>
        </div>

        <div class="tabela-container">
            <table>
                <thead>
                    <tr>
                        <th>Disciplina</th>
                        <th>Alunos</th>
                        <th>Média da turma</th>
                        <th>Maior média</th>
                        <th>Menor média</th>
                        <th>Frequência média</th>
                        <th>Aprovados</th>
                        <th>Reprovados</th>
                        <th>Incompletos</th>
                    </tr>
                </thead>

                <tbody>
                    ${resultados.map(resultado => `
                        <tr>
                            <td>${escaparHTML(resultado.nome)}</td>
                            <td>${resultado.totalAlunos}</td>
                            <td>${formatarNumero(resultado.mediaTurma)}</td>
                            <td>${formatarNumero(resultado.maiorMedia)}</td>
                            <td>${formatarNumero(resultado.menorMedia)}</td>
                            <td>${formatarPercentual(resultado.frequenciaMedia)}</td>
                            <td>${resultado.aprovados}</td>
                            <td>${resultado.reprovados}</td>
                            <td>${resultado.incompletos}</td>
                        </tr>
                    `).join("")}
                </tbody>
            </table>
        </div>
    `;
}


// =====================================================
// FILTROS
// =====================================================

function carregarFiltros() {
    if (filtroCurso) {
        filtroCurso.disabled = false;

        const label = document.querySelector('label[for="filtroCurso"]');
        if (label) label.textContent = "Disciplina";

        filtroCurso.innerHTML = `
            <option value="">Todas as disciplinas</option>
            ${disciplinas.map(disciplina => `
                <option value="${escaparHTML(disciplina.codigo)}">
                    ${escaparHTML(disciplina.nome)}
                </option>
            `).join("")}
        `;
    }

    if (filtroSituacao) {
        filtroSituacao.disabled = false;

        filtroSituacao.innerHTML = `
            <option value="">Todas as situações</option>
            <option value="APROVADO">Aprovado</option>
            <option value="REPROVADO_MEDIA">Reprovado por média</option>
            <option value="REPROVADO_FALTA">Reprovado por falta</option>
            <option value="INCOMPLETO">Incompleto</option>
        `;
    }
}


// =====================================================
// LISTAGEM DE ESTUDANTES
// =====================================================

function obterSituacaoGeralEstudante(estudanteId) {
    const registros = registrosDesempenho.filter(
        registro => String(registro.estudanteId) === String(estudanteId)
    );

    if (registros.some(registro => registro.situacao === "REPROVADO_FALTA")) {
        return "REPROVADO_FALTA";
    }

    if (registros.some(registro => registro.situacao === "REPROVADO_MEDIA")) {
        return "REPROVADO_MEDIA";
    }

    if (registros.length === 0 ||
        registros.some(registro => registro.situacao === "INCOMPLETO")) {
        return "INCOMPLETO";
    }

    return "APROVADO";
}


function exibirEstudantes(dados) {
    listaEstudantes.innerHTML = "";

    if (!dados || dados.length === 0) {
        listaEstudantes.innerHTML = `
            <tr>
                <td colspan="6">Nenhum estudante encontrado.</td>
            </tr>
        `;
        return;
    }

    dados.forEach(estudante => {
        const linha = document.createElement("tr");

        const registros = registrosDesempenho.filter(
            registro => String(registro.estudanteId) === String(estudante.id)
        );

        const codigos = [...new Set(
            registros.map(registro => registro.disciplinaCodigo)
        )];

        const nomesDisciplinas = codigos.map(codigo => {
            const disciplina = disciplinas.find(
                item => item.codigo === codigo
            );
            return disciplina?.nome ?? codigo;
        });

        const situacao = obterSituacaoGeralEstudante(estudante.id);

        const valores = [
            estudante.id,
            estudante.nome,
            estudante.email ?? "-",
            nomesDisciplinas.join(", ") || "-",
            obterNomeSituacao(situacao)
        ];

        valores.forEach(valor => {
            const celula = document.createElement("td");
            celula.textContent = valor;
            linha.appendChild(celula);
        });

        const celulaAcoes = document.createElement("td");
        const btnVisualizar = document.createElement("button");

        btnVisualizar.textContent = "Visualizar";
        btnVisualizar.dataset.id = estudante.id;

        celulaAcoes.appendChild(btnVisualizar);
        linha.appendChild(celulaAcoes);

        listaEstudantes.appendChild(linha);
    });
}


// =====================================================
// PESQUISA E FILTROS DE ESTUDANTES
// =====================================================

function filtrarEstudantes() {
    const pesquisa = campoPesquisa.value.toLowerCase().trim();
    const disciplinaSelecionada = filtroCurso?.value ?? "";
    const situacaoSelecionada = filtroSituacao?.value ?? "";

    const resultado = estudantes.filter(estudante => {
        const nome = String(estudante.nome ?? "").toLowerCase();
        const id = String(estudante.id ?? "");

        const correspondePesquisa =
            nome.includes(pesquisa) || id.includes(pesquisa);

        const registros = registrosDesempenho.filter(
            registro => String(registro.estudanteId) === String(estudante.id)
        );

        const correspondeDisciplina =
            !disciplinaSelecionada ||
            registros.some(
                registro => registro.disciplinaCodigo === disciplinaSelecionada
            );

        const situacaoGeral = obterSituacaoGeralEstudante(estudante.id);

        const correspondeSituacao =
            !situacaoSelecionada ||
            registros.some(
                registro => registro.situacao === situacaoSelecionada
            );

        return correspondePesquisa &&
            correspondeDisciplina &&
            (situacaoSelecionada
                ? correspondeSituacao
                : true);
    });

    exibirEstudantes(resultado);
}


// =====================================================
// DETALHES DO ESTUDANTE
// =====================================================

function visualizarEstudante(id) {
    const estudante = estudantes.find(
        item => String(item.id) === String(id)
    );

    if (!estudante) return;

    const registros = registrosDesempenho.filter(
        registro => String(registro.estudanteId) === String(id)
    );

    const situacaoGeral = obterSituacaoGeralEstudante(id);

    detalhesEstudante.innerHTML = `
        <div class="secao-cabecalho">
            <h2>Detalhes do estudante</h2>
            <p>Desempenho acadêmico individual.</p>
        </div>

        <div class="informacoes-estudante">
            <p><strong>ID:</strong> ${escaparHTML(estudante.id)}</p>
            <p><strong>Nome:</strong> ${escaparHTML(estudante.nome)}</p>
            <p><strong>E-mail:</strong> ${escaparHTML(estudante.email ?? "-")}</p>
            <p><strong>Situação geral:</strong> ${escaparHTML(obterNomeSituacao(situacaoGeral))}</p>
        </div>

        <div class="secao-cabecalho" style="margin-top: 30px;">
            <h2>Desempenho por disciplina</h2>
            <p>Notas, média, frequência e situação em cada matrícula.</p>
        </div>

        ${registros.length === 0
            ? "<p>Não existem matrículas para este estudante.</p>"
            : registros.map(registro => {
                const notasEstudante = notas.filter(
                    nota =>
                        String(nota.estudante_id) === String(estudante.id) &&
                        nota.disciplina_codigo === registro.disciplinaCodigo
                );

                const frequencia = frequencias.find(
                    item =>
                        String(item.estudante_id) === String(estudante.id) &&
                        item.disciplina_codigo === registro.disciplinaCodigo
                );

                const disciplina = disciplinas.find(
                    item => item.codigo === registro.disciplinaCodigo
                );

                return `
                    <div class="detalhes" style="margin-top: 18px;">
                        <h3>${escaparHTML(disciplina?.nome ?? registro.disciplina)}</h3>

                        <div class="informacoes-estudante">
                            <p><strong>Semestre:</strong> ${escaparHTML(registro.semestre)}</p>
                            <p><strong>Média:</strong> ${formatarNumero(registro.media)}</p>
                            <p><strong>Frequência:</strong> ${formatarPercentual(registro.frequencia)}</p>
                            <p><strong>Situação:</strong> ${escaparHTML(obterNomeSituacao(registro.situacao))}</p>
                            <p><strong>Aulas presentes:</strong> ${frequencia?.presente ?? "-"}</p>
                            <p><strong>Aulas ministradas:</strong> ${disciplina?.aulas_ministradas ?? "-"}</p>
                        </div>

                        <h4 style="margin-top: 20px; margin-bottom: 12px;">
                            Notas das avaliações
                        </h4>

                        <div class="tabela-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Avaliação</th>
                                        <th>Nota original</th>
                                        <th>Nota convertida (0 a 10)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    ${notasEstudante.length
                                        ? notasEstudante.map(nota => {
                                            const avaliacao = avaliacoes.find(
                                                item => item.id === nota.avaliacao_id
                                            );

                                            return `
                                                <tr>
                                                    <td>${escaparHTML(avaliacao?.titulo ?? "Avaliação")}</td>
                                                    <td>${formatarNumero(nota.valor)}</td>
                                                    <td>${formatarNumero(nota.nota10)}</td>
                                                </tr>
                                            `;
                                        }).join("")
                                        : `
                                            <tr>
                                                <td colspan="3">Nenhuma nota lançada.</td>
                                            </tr>
                                        `
                                    }
                                </tbody>
                            </table>
                        </div>
                    </div>
                `;
            }).join("")
        }
    `;

    detalhesEstudante.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}


// =====================================================
// CARREGAMENTO DOS DADOS DA API
// =====================================================

async function carregarDados() {
    listaEstudantes.innerHTML = `
        <tr>
            <td colspan="6">Carregando dados acadêmicos...</td>
        </tr>
    `;

    try {
        const dados = await window.pywebview.api.obter_relatorio();

        if (!dados || !Array.isArray(dados.estudantes)) {
            throw new Error("A API não retornou os dados esperados.");
        }

        estudantes = dados.estudantes;
        disciplinas = dados.disciplinas ?? [];
        matriculas = dados.matriculas ?? [];
        avaliacoes = dados.avaliacoes ?? [];
        notas = dados.notas ?? [];
        frequencias = dados.frequencias ?? [];

        registrosDesempenho = relatorioDesempenho({
            estudantes,
            disciplinas,
            matriculas,
            frequencias,
            notas
        }, CONFIG);

        atualizarIndicadores();
        montarAreaDisciplinas();
        carregarFiltros();
        exibirEstudantes(estudantes);

        console.log("Relatório acadêmico carregado:", dados);
        console.log("Desempenho calculado:", registrosDesempenho);

    } catch (erro) {
        console.error("Erro ao carregar relatório:", erro);

        listaEstudantes.innerHTML = `
            <tr>
                <td colspan="6">
                    Não foi possível carregar os dados acadêmicos.
                    Verifique se a API e o banco de dados estão funcionando.
                </td>
            </tr>
        `;
    }
}


// =====================================================
// EVENTOS
// =====================================================

listaEstudantes.addEventListener("click", evento => {
    const botao = evento.target.closest("[data-id]");

    if (!botao) return;

    visualizarEstudante(botao.dataset.id);
});

btnPesquisar.addEventListener("click", filtrarEstudantes);

campoPesquisa.addEventListener("input", filtrarEstudantes);

if (filtroCurso) {
    filtroCurso.addEventListener("change", filtrarEstudantes);
}

if (filtroSituacao) {
    filtroSituacao.addEventListener("change", filtrarEstudantes);
}

btnLimpar.addEventListener("click", () => {
    campoPesquisa.value = "";

    if (filtroCurso) filtroCurso.value = "";
    if (filtroSituacao) filtroSituacao.value = "";

    filtrarEstudantes();
});


// =====================================================
// MENU LATERAL
// =====================================================

const itensMenu = document.querySelectorAll(".menu-item");

itensMenu.forEach(item => {
    item.addEventListener("click", () => {
        itensMenu.forEach(menu => menu.classList.remove("ativo"));
        item.classList.add("ativo");
    });
});


// =====================================================
// INICIALIZAÇÃO
// =====================================================

window.addEventListener("pywebviewready", carregarDados);
