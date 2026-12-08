import {useState} from 'react';
import {errorMessage} from '../api/client';
import {useSession} from '../context/SessionContext';
import AuthLoginView from '../components/AuthLoginView';

export default function AuthScreen() {
  const session=useSession();
  const [login,setLogin]=useState('');
  const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState<string|null>(null);
  const submit=async()=>{
    if(busy)return;
    setBusy(true);setError(null);
    try {
      if(!login.trim()||!password)throw new Error('Введите логин и пароль.');
      await session.signIn(session.baseUrl,login,password);
    } catch(err) {setError(errorMessage(err));}
    finally {setBusy(false);}
  };
  return <AuthLoginView login={login} password={password} busy={busy}
    error={error} message={session.notice}
    onLoginChange={setLogin} onPasswordChange={setPassword} onSubmit={()=>void submit()} />;
}
