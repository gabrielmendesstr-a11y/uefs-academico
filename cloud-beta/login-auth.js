import {createClient} from 'https://esm.sh/@supabase/supabase-js@2.49.4';
const client=createClient('https://woefvzdkgyqjjnedrwbk.supabase.co','sb_publishable_GSqWVgFBQEkVNwllPdp4Uw_ZZKjvdJu');
const $=id=>document.getElementById(id);
const redirect=new URL('login.html',location.href).href;
let checking=false;
async function status(){
  if(checking)return;
  checking=true;
  try{
    const {data:{user},error:authError}=await client.auth.getUser();
    if(authError)throw authError;
    $('logout').hidden=!user;
    if(!user){$('message').textContent='Entre com Google para continuar.';return}
    const {data,error}=await client.from('profiles').select('status,role').eq('id',user.id).maybeSingle();
    if(error)throw error;
    if(data?.status==='approved'){location.replace('index.html');return}
    $('message').textContent=!data?'Cadastro ainda não encontrado. Aguarde a validação administrativa.':data.status==='pending'?'Cadastro recebido. Aguardando aprovação administrativa.':'Acesso não autorizado. Contate a administração.';
  }catch(e){$('message').textContent='Não foi possível verificar o acesso. Tente novamente.';console.error('Auth status error',e)}
  finally{checking=false}
}
$('google').onclick=async()=>{
  $('google').disabled=true;
  $('message').textContent='Redirecionando para o Google…';
  try{
    const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:redirect}});
    if(error)throw error;
  }catch(e){$('message').textContent='Falha ao iniciar login Google. Verifique a configuração do provedor.';console.error('OAuth error',e);$('google').disabled=false}
};
$('logout').onclick=async()=>{
  const {error}=await client.auth.signOut();
  if(error){$('message').textContent='Não foi possível sair. Tente novamente.';return}
  $('logout').hidden=true;
  $('message').textContent='Sessão encerrada.';
};
client.auth.onAuthStateChange(()=>{setTimeout(status,0)});
status();