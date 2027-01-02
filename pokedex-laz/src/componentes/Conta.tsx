import { useState } from 'react'
import { cadastrar, entrar, lojaConta } from '../api/conta'
import { lojaPerfil } from '../api/online'

/** Cadastro ou entrada. Não pede e-mail: só nome de treinador e senha. */
export function FormConta() {
  const [novo, setNovo] = useState(true), [nick, setNick] = useState(() => lojaPerfil.ler().nome), [senha, setSenha] = useState(''), [erro, setErro] = useState<string | null>(null), [indo, setIndo] = useState(false)
  async function enviar() {
    setErro(null)
    if (novo && nick.trim().length < 3) { setErro('O nome precisa ter pelo menos 3 letras.'); return }
    if (novo && senha.length < 6) { setErro('A senha precisa ter pelo menos 6 caracteres.'); return }
    setIndo(true)
    const r = await (novo ? cadastrar : entrar)(nick.trim(), senha)
    setIndo(false)
    if (r) { setErro(r); return }
    lojaPerfil.mudar((p) => ({ ...p, nome: lojaConta.ler()!.eu.nick }))
  }
  return (
    <form className="form-conta" onSubmit={(e) => { e.preventDefault(); void enviar() }}>
      <h2>{novo ? 'Crie seu treinador' : 'Entrar'}</h2>
      <p>{novo ? 'Leva dez segundos e não pede e-mail.' : 'Use o nome e a senha do seu cadastro.'}</p>
      <label>Nome de treinador<input value={nick} onChange={(e) => setNick(e.target.value)} maxLength={12} autoComplete="username" required /></label>
      <label>Senha<input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} maxLength={72} autoComplete={novo ? 'new-password' : 'current-password'} required /></label>
      {novo && <p className="nota">Use uma senha só para este jogo e guarde bem: sem e-mail, não dá para recuperar.</p>}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <button className="cheio" disabled={indo}>{indo ? 'Um instante' : novo ? 'Criar e entrar' : 'Entrar'}</button>
      <button type="button" className="ligacao" onClick={() => { setNovo(!novo); setErro(null) }}>{novo ? 'Já tenho cadastro' : 'Quero me cadastrar'}</button>
    </form>
  )
}
