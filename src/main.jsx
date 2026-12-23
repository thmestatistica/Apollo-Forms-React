// Importando dependencias
import { StrictMode } from 'react' // Modo Estrito do React
import { createRoot } from 'react-dom/client' // Novo método de criação de root no React 18+
import { createBrowserRouter, RouterProvider } from 'react-router-dom' // React Router
// Importando CSS
import './index.css'

// Importando componentes
// **Componente Root agora envolve o AuthProvider**
import App from './App.jsx'
import Error from './routes/error/Error.jsx'
import HomeForms from './routes/HomeForms.jsx'

// Importando ProtectedRoute para rotas protegidas
import { ProtectedRoute } from './components/auth/ProtectRoutes.jsx'

// Componentes de Login (Públicos)
import LoginTerapeuta from './routes/terapeuta/LoginTerapeuta.jsx'
import LoginPaciente from './routes/paciente/LoginPaciente.jsx'

// Componentes de Forms (Protegidos)
import FormsTerapeuta from './routes/terapeuta/FormsTerapeuta.jsx'
import PacienteForms from './routes/paciente/PacienteForms.jsx'

// Componentes de Telas Iniciais (Protegidos)
import TelaInicialTerapeuta from './routes/terapeuta/TelaInicialTerapeuta.jsx'
import TelaInicialPaciente from './routes/paciente/TelaInicialPaciente.jsx'
import FormularioGenerico from './routes/forms/FormGen.jsx'
import EditarFormulario from './routes/terapeuta/EditarFormulario.jsx'
import EditTela from './routes/terapeuta/EditTela.jsx'
import JornadaPage from './routes/terapeuta/Jornada.jsx'
import VisualizarFormulario from './routes/terapeuta/VisualizarFormulario.jsx'
import VisualizarListaFormulario from './routes/terapeuta/VisualizarListaFormularios.jsx'
import GestaoReavaliacao from './routes/terapeuta/GestaoReavaliacao.jsx'
import LacamentosPendencias from './routes/terapeuta/LacamentosPendencias.jsx'
import AgendaSemanalTerapeuta from './routes/terapeuta/AgendaSemanalTerapeuta.jsx'
import AgendaSemanalPaciente from './routes/terapeuta/AgendaSemanalPaciente.jsx'
import UploadArquivos from './routes/terapeuta/UploadArquivos.jsx'

import PDFPreview from './routes/scales/PDFPreview.jsx'
import TabelaScorePreview from './routes/scales/TabelaScorePreview.jsx'
import LoginMedicoParceiro from './routes/medico_parceiro/LoginMedicoParceiro.jsx'
import FormsMedicoParceiro from './routes/medico_parceiro/FormsMedicoParceiro.jsx'
import TelaInicialMedicoParceiro from './routes/medico_parceiro/TelaInicialMedicoParceiro.jsx'
import JornadaMedicoParceiro from './routes/medico_parceiro/JornadaMedicoParceiro.jsx'
import AgendaSemanalMedico from './routes/medico_parceiro/AgendaSemanalMedico.jsx'
import AgendaSemanalPacienteMedico from './routes/medico_parceiro/AgendaSemanalMedico.jsx'
import ListagemPendencias from './components/gestaoPendencias/ListagemPendencias.jsx'
import GestaoPendencias from './routes/terapeuta/GestaoPendencias.jsx'
import { useAuth } from './hooks/useAuth.jsx'
import GestaoEvolucao from './routes/terapeuta/GestaoEvolucao.jsx'
import EditarCalculo from './routes/terapeuta/EditarCalculo.jsx'

// --- Configuração simples das Rotas com createBrowserRouter ---
const router = createBrowserRouter([
  {
    element: <App />,
    path: '/',
    errorElement: <Error/>,
    children: [
        // Rotas Públicas (acessíveis sem login)
        { element: <HomeForms/>, path: '/' },

        // Rotas de Login Específicas
        { element: <LoginTerapeuta/>, path: '/login/terapeuta'},  
        { element: <LoginMedicoParceiro/>, path: '/login/medico-parceiro'},
        { element: <LoginPaciente/>, path: '/login/paciente'},

        // --- 1. Rota de Layout Protegida para TERAPEUTAS ---
        // Usa o ProtectedRoute para checar o role 'terapeuta'
        {
            element: <ProtectedRoute allowedRoles={['terapeuta']}/>,
            children: [
                // O FormsTerapeuta é o elemento pai, e usa <Outlet>
                {
                    element: <FormsTerapeuta />,
                    path: '/forms-terapeuta',
                    children: [
                        { 
                            element: <TelaInicialTerapeuta />, 
                            path: 'tela-inicial' 
                        },
                        {
                            element: <FormularioGenerico />,
                            path: 'formulario/:tipo_form/:id_form' // Rota dinâmica baseada no id
                        },
                        {
                            element: <EditarFormulario />,
                            path: 'editar-formulario',
                        },
                        {
                            element: <JornadaPage />,
                            path: 'jornada' 
                        },
                        {
                            element: <VisualizarFormulario />,
                            path: 'visualizar-formulario/:id' 
                        },
                        {
                            element: <EditarCalculo />,
                            path: 'editar-calculo/:id'
                        },
                        {
                            element: <VisualizarListaFormulario />,
                            path: 'visualizar-formularios' 
                        },
                        {
                            element: <GestaoReavaliacao />,
                            path: 'gestao' 
                        },
                        {
                            element: <GestaoPendencias />,
                            path: 'gestao-pendencias'
                        },
                        {
                            element: <GestaoEvolucao />,
                            path: 'pendencias-evolucao'
                        },
                        {
                            element: <EditTela />,
                            path: "editar-formulario/:id_form"
                        },
                        {
                            element: <LacamentosPendencias />,
                            path: 'lancamentos-pendencias'
                        },
                        {
                            element: <AgendaSemanalTerapeuta/>,
                            path: 'agenda-semanal-terapeuta'
                        },
                        {
                            element: <AgendaSemanalPaciente/>,
                            path: 'agenda-semanal-paciente'
                        },
                        {
                            element: <PDFPreview/>,
                            path: 'formulario/scales/:id_form'
                        },
                        {
                            element: <TabelaScorePreview/>,
                            path: 'formulario/tabela-escores'
                        },
                        {
                            element: <UploadArquivos />,
                            path: 'upload-arquivos'
                        }
                    ]
                }
            ]
        },

        // --- 2. Rota de Layout Protegida para MEDICO PARCEIRO ---
        // Usa o ProtectedRoute para checar o role 'medico-parceiro'
        {
            element: <ProtectedRoute allowedRoles={['medico-parceiro']}/>,
            children: [
                {
                    element: <FormsMedicoParceiro />,
                    path: '/forms-medico-parceiro',
                    children: [
                        { 
                            element: <TelaInicialMedicoParceiro />,
                            path: 'tela-inicial'
                        },
                        {
                            element: <JornadaMedicoParceiro />,
                            path: 'jornada'
                        },
                        {
                            element: <AgendaSemanalPacienteMedico />,
                            path: 'agenda-semanal-medico'
                        }
                    ]
                }
            ]
        },

        // --- 3. Rota de Layout Protegida para PACIENTE ---
        // Usa o ProtectedRoute para checar o role 'paciente'
        {
            element: <ProtectedRoute allowedRoles={['paciente']}/>,
            children: [
                {
                    element: <PacienteForms />,
                    path: '/forms-paciente',
                    children: [
                        { element: <TelaInicialPaciente />, path: 'tela-inicial' },
                    ]
                }
            ]
        },
        
    ]
}])

// Renderizando a aplicação com o RouterProvider
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RouterProvider router={router} /> 
  </StrictMode>,
)