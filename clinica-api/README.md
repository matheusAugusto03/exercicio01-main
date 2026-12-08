# API da Clínica

API REST desenvolvida com NestJS, TypeScript e MongoDB para gerenciar
pacientes, médicos e consultas.

## Requisitos

- Node.js e npm
- MongoDB local ou uma instância MongoDB acessível

## Instalação

```bash
npm install
```

## Configuração do banco de dados

Por padrão, a API se conecta ao MongoDB em
`mongodb://127.0.0.1:27017/clinica`.

Para usar outra conexão, defina a variável de ambiente `MONGODB_URI` antes de
iniciar a aplicação. No PowerShell:

```powershell
$env:MONGODB_URI = "mongodb://localhost:27017/clinica"
$env:JWT_SECRET = "<segredo-aleatorio-com-pelo-menos-32-bytes>"
npm run start:dev
```

`JWT_SECRET` é obrigatório, deve ter pelo menos 32 bytes e ser mantido em
segredo. Os tokens de acesso expiram após uma hora.

Não envie arquivos `.env` com credenciais ou informações sensíveis para o
repositório. Eles são ignorados pelo Git.

## Executar a aplicação

```bash
# modo normal
npm run start

# modo de desenvolvimento, com reinicialização automática
npm run start:dev

# modo de produção (após compilar)
npm run build
npm run start:prod
```

A API usa a porta `3000` por padrão. Para alterar a porta, defina a variável de
ambiente `PORT`.

## Rotas

### Autenticação

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/auth/login` | Autentica paciente ou médico por e-mail e senha |

O login retorna `access_token`, assinado com `sub` e `email` (sem senha ou
papel). Envie-o nas demais requisições pelo cabeçalho
`Authorization: Bearer <access_token>`. Todas as rotas exigem autenticação,
exceto o login, `GET /` e o cadastro `POST /pacientes`. Criar, editar e remover
médicos exige token com papel de médico, derivado do cadastro; as leituras
exigem apenas autenticação. A criação inicial de médicos deve ser provisionada
de forma controlada.

### Pacientes

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/pacientes` | Cadastra um paciente |
| `GET` | `/pacientes` | Lista e filtra pacientes |
| `GET` | `/pacientes/:id` | Busca um paciente pelo ID |
| `PATCH` | `/pacientes/:id` | Atualiza parcialmente nome, idade ou convênio |
| `PATCH` | `/pacientes/:id/reativar` | Reativa o cadastro de um paciente |
| `DELETE` | `/pacientes/:id` | Desativa logicamente paciente sem consultas agendadas |

Exemplo de corpo para `POST /pacientes`:

```json
{
  "email": "ana@example.com",
  "senha": "senha-segura",
  "cpf": "12345678900",
  "nome": "Ana Silva",
  "idade": 30,
  "convenio": "Unimed",
  "ativo": true
}
```

Filtros disponíveis: `convenio` e busca parcial por `nome`, sem diferenciar
letras maiúsculas de minúsculas.

```text
/pacientes?convenio=Unimed&nome=ana&page=1&limit=10&sortBy=nome&sortOrder=asc
```

### Médicos

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/medicos` | Cadastra um médico |
| `GET` | `/medicos` | Lista e filtra médicos |
| `GET` | `/medicos/:id` | Busca um médico pelo ID |
| `PATCH` | `/medicos/:id` | Atualiza parcialmente especialidade ou valor da consulta |
| `DELETE` | `/medicos/:id` | Remove médico sem proteção nem histórico de consultas |

Exemplo de corpo para `POST /medicos`:

```json
{
  "email": "joao@example.com",
  "senha": "senha-segura",
  "crm": "12345",
  "nome": "João Souza",
  "especialidade": "Cardiologia",
  "valorConsulta": 150
}
```

Filtros disponíveis: `especialidade`, `minValor` e `maxValor`.

```text
/medicos?especialidade=Cardiologia&minValor=100&maxValor=300
```

### Consultas

| Método | Rota | Descrição |
|---|---|---|
| `POST` | `/consultas` | Cadastra uma consulta |
| `GET` | `/consultas` | Lista e filtra consultas |
| `GET` | `/consultas/:id` | Busca uma consulta pelo ID |
| `PATCH` | `/consultas/:id` | Atualiza valor, observações médicas ou status |
| `PATCH` | `/consultas/:id/finalizar` | Finaliza uma consulta agendada e atualiza o histórico do paciente |
| `PATCH` | `/consultas/:id/cancelar` | Cancela uma consulta e registra a data de exclusão |
| `DELETE` | `/consultas/:id` | Remove fisicamente uma consulta cancelada |

Exemplo de corpo para `POST /consultas`:

```json
{
  "codigoAtendimento": "ATD-001",
  "pacienteId": "507f1f77bcf86cd799439011",
  "medicoId": "507f1f77bcf86cd799439012",
  "valorCobrado": 150,
  "status": "Agendada"
}
```

Filtros disponíveis: `status`, `minValor` e `maxValor`.
Os status permitidos são `Agendada`, `Realizada` e `Cancelada`.
Para finalizar uma consulta agendada, envie opcionalmente
`observacoesMedicas` para `PATCH /consultas/:id/finalizar`. A finalização muda
o status para `Realizada` e incrementa `totalConsultasRealizadas` do paciente
vinculado. Consultas canceladas ou já realizadas não podem ser finalizadas.
`PATCH /consultas/:id/cancelar` cancela uma consulta não finalizada e registra
`deletedAt`. Uma consulta já realizada não pode ser cancelada.
`PATCH /pacientes/:id/reativar` restaura `ativo: true` para o paciente indicado.
As rotas DELETE respondem com `204 No Content`. Pacientes com consultas
agendadas não podem ser desativados. Médicos protegidos ou com qualquer
histórico de consultas não podem ser removidos. Consultas só podem ser
removidas fisicamente depois de canceladas.

```text
/consultas?status=Agendada&minValor=50&maxValor=200
```

### Ordenação e paginação

As rotas de listagem aceitam:

- `page`: número da página (padrão: `1`)
- `limit`: quantidade de resultados por página (padrão: `10`, máximo: `100`)
- `sortBy`: campo permitido para ordenação
- `sortOrder`: direção da ordenação, `asc` ou `desc` (padrão: `desc`)

As respostas não incluem o campo interno `__v`. Nas buscas por ID, um ID
inválido retorna `400`; se o registro não existir, a API retorna `404`.

### Respostas de criação e erros

As rotas `POST` recebem os dados pelo corpo JSON, persistem o documento e
respondem com status `201`, incluindo o documento criado e o cabeçalho
`Location` com o endereço do novo recurso.

- `409 Conflict`: CPF, CRM ou código de atendimento já cadastrado.
- `400 Bad Request`: dados inválidos, incluindo violações de enum ou de valor
  mínimo definido no schema.
- `404 Not Found`: documento não encontrado na busca por ID.

As rotas `PATCH` atualizam somente os campos enviados. Campos internos, como
`_id`, `createdAt` e `__v`, não podem ser alterados. Em médicos, uma consulta
atualizada para menos de `50` gera um alerta no log da aplicação.

## Testes

```bash
# testes unitários
npm test

# testes de ponta a ponta
npm run test:e2e

# testes com cobertura
npm run test:cov
```

## Recursos

- [Documentação do NestJS](https://docs.nestjs.com)
- [Documentação do Mongoose](https://mongoosejs.com/docs/)
- [Documentação do MongoDB](https://www.mongodb.com/docs/)
