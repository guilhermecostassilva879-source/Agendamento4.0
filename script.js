// ============================================
// CONFIGURAÇÃO DO SUPABASE
// ============================================
const SUPABASE_URL = 'https://vdkzcfuafwiatnowxehj.supabase.co';
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZka3pjZnVhZndpYXRub3d4ZWhqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIzNzEyNzMsImV4cCI6MjA5Nzk0NzI3M30.exqpGF8r-FrVJmxG8XxrifBw6YTrx6izV2jtmXx3Jmk';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// ============================================
// GERAR BLOCOS DE AULAS DINAMICAMENTE
// ============================================
function gerarAulas(turno, divId) {
    const container = document.getElementById(divId);
    container.innerHTML = '';
    
    const nomes = [
        'Sala 1',
        'Sala 5',
        'Carrinho 1',
        'Carrinho 2',
        'Carrinho 3',
        'Carrinho 4'
    ];
    
    for (let i = 1; i <= 6; i++) {
        const card = document.createElement('div');
        card.className = 'card-aula';
        card.id = `${turno}-aula-${i}`;
        
        // Header da aula com título e select de recurso
        const header = document.createElement('div');
        header.className = 'aula-header';
        
        const titulo = document.createElement('span');
        titulo.className = 'aula-titulo';
        titulo.textContent = nomes[i - 1];
        
        // SELECT DE RECURSO
        const select = document.createElement('select');
        select.className = 'aula-select';
        select.id = `${turno}-aula-${i}-recurso`;
        select.dataset.turno = turno;
        select.dataset.aula = i;
        
        const opcoesRecursos = ['Sala 1', 'Sala 5', 'Carrinho 1', 'Carrinho 2', 'Carrinho 3', 'Carrinho 4'];
        opcoesRecursos.forEach(opcao => {
            const option = document.createElement('option');
            option.value = opcao;
            option.textContent = opcao;
            if (opcao === nomes[i - 1]) option.selected = true;
            select.appendChild(option);
        });
        
        header.appendChild(titulo);
        header.appendChild(select);
        
        // TextArea para escrita livre
        const textarea = document.createElement('textarea');
        textarea.className = 'aula-textarea';
        textarea.id = `${turno}-aula-${i}-nota`;
        textarea.dataset.turno = turno;
        textarea.dataset.aula = i;
        textarea.placeholder = `Digite as notas e observações para a ${i}ª Aula do turno ${turno}...`;
        
        card.appendChild(header);
        card.appendChild(textarea);
        container.appendChild(card);
    }
}

// ============================================
// OBTER DATA SELECIONADA
// ============================================
function getDataSelecionada() {
    return document.getElementById('data-agendamento').value;
}

// ============================================
// SALVAR NO SUPABASE (UPSERT)
// ============================================
async function salvarNoSupabase() {
    const data = getDataSelecionada();
    
    if (!data) {
        alert('Por favor, selecione uma data.');
        return;
    }

    const registros = [];
    
    // Coletar dados da Manhã
    for (let i = 1; i <= 6; i++) {
        const recursoEl = document.getElementById(`manhã-aula-${i}-recurso`);
        const notaEl = document.getElementById(`manhã-aula-${i}-nota`);
        
        if (!recursoEl || !notaEl) {
            console.error(`Elemento manhã aula ${i} não encontrado`);
            continue;
        }
        
        registros.push({
            data: data,
            turno: 'manhã',
            aula_numero: i,
            recurso: recursoEl.value,
            nota: notaEl.value
        });
    }
    
    // Coletar dados da Tarde
    for (let i = 1; i <= 6; i++) {
        const recursoEl = document.getElementById(`tarde-aula-${i}-recurso`);
        const notaEl = document.getElementById(`tarde-aula-${i}-nota`);
        
        if (!recursoEl || !notaEl) {
            console.error(`Elemento tarde aula ${i} não encontrado`);
            continue;
        }
        
        registros.push({
            data: data,
            turno: 'tarde',
            aula_numero: i,
            recurso: recursoEl.value,
            nota: notaEl.value
        });
    }

    try {
        console.log('Enviando registros:', registros);
        
        const { data: resultado, error } = await supabaseClient
            .from('agendamentos')
            .upsert(registros, { 
                onConflict: 'data,turno,aula_numero'
            });

        if (error) {
            console.error('Erro ao salvar:', error);
            mostrarFeedbackErro(error.message);
            return;
        }

        console.log('Salvo com sucesso:', resultado);
        mostrarFeedbackSalvo();
        
    } catch (err) {
        console.error('Erro inesperado:', err);
        mostrarFeedbackErro('Erro de conexão com o servidor.');
    }
}

// ============================================
// RECUPERAR DADOS DO SUPABASE
// ============================================
async function recuperarDadosDoSupabase() {
    const data = getDataSelecionada();
    
    if (!data) {
        limparCampos();
        return;
    }

    try {
        const { data: registros, error } = await supabaseClient
            .from('agendamentos')
            .select('*')
            .eq('data', data);

        if (error) {
            console.error('Erro ao carregar:', error);
            limparCampos();
            return;
        }

        if (!registros || registros.length === 0) {
            limparCampos();
            return;
        }

        registros.forEach(registro => {
            const turno = registro.turno;
            const aula = registro.aula_numero;
            
            const selectEl = document.getElementById(`${turno}-aula-${aula}-recurso`);
            const textareaEl = document.getElementById(`${turno}-aula-${aula}-nota`);
            
            if (selectEl) selectEl.value = registro.recurso || 'Sala 1';
            if (textareaEl) textareaEl.value = registro.nota || '';
        });

    } catch (err) {
        console.error('Erro inesperado ao carregar:', err);
        limparCampos();
    }
}

// ============================================
// LIMPAR CAMPOS
// ============================================
function limparCampos() {
    for (let i = 1; i <= 6; i++) {
        const selectManha = document.getElementById(`manhã-aula-${i}-recurso`);
        const textareaManha = document.getElementById(`manhã-aula-${i}-nota`);
        const selectTarde = document.getElementById(`tarde-aula-${i}-recurso`);
        const textareaTarde = document.getElementById(`tarde-aula-${i}-nota`);
        
        if (selectManha) selectManha.selectedIndex = 0;
        if (textareaManha) textareaManha.value = '';
        if (selectTarde) selectTarde.selectedIndex = 0;
        if (textareaTarde) textareaTarde.value = '';
    }
}

// ============================================
// FEEDBACK VISUAL
// ============================================
function mostrarFeedbackSalvo() {
    const btn = document.getElementById('btn-salvar');
    const textoOriginal = btn.textContent;
    const bgOriginal = btn.style.background;
    
    btn.textContent = '✓ Salvo no Supabase!';
    btn.style.background = 'linear-gradient(90deg, #28a745 0%, #20c997 100%)';
    
    setTimeout(() => {
        btn.textContent = textoOriginal;
        btn.style.background = bgOriginal;
    }, 2000);
}

function mostrarFeedbackErro(mensagem) {
    const btn = document.getElementById('btn-salvar');
    const textoOriginal = btn.textContent;
    
    btn.textContent = `✗ Erro: ${mensagem}`;
    btn.style.background = 'linear-gradient(90deg, #dc3545 0%, #c82333 100%)';
    
    setTimeout(() => {
        btn.textContent = textoOriginal;
        btn.style.background = 'linear-gradient(90deg, #1e3c72 0%, #2a5298 100%)';
    }, 3000);
}

// ============================================
// CONFIGURAR DATA ATUAL
// ============================================
function configurarDataAtual() {
    const inputData = document.getElementById('data-agendamento');
    const hoje = new Date();
    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    const dia = String(hoje.getDate()).padStart(2, '0');
    
    inputData.value = `${ano}-${mes}-${dia}`;
}

// ============================================
// INICIALIZAR SISTEMA
// ============================================
function inicializarSistema() {
    configurarDataAtual();
    gerarAulas('manhã', 'manhã-aulas');
    gerarAulas('tarde', 'tarde-aulas');
    recuperarDadosDoSupabase();
    
    document.getElementById('data-agendamento').addEventListener('change', recuperarDadosDoSupabase);
    document.getElementById('btn-salvar').addEventListener('click', salvarNoSupabase);
}

document.addEventListener('DOMContentLoaded', inicializarSistema);