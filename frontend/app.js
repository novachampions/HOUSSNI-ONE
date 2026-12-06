const toast=document.getElementById('toast');let toastTimer;
function note(s){toast.textContent=s;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),3500)}
function show(id){document.querySelectorAll('.screen').forEach(x=>x.classList.remove('active'));document.getElementById(id).classList.add('active');document.querySelectorAll('.nav-item').forEach(x=>x.classList.toggle('selected',x.dataset.screen===id));window.scrollTo(0,0)}
const SUPABASE_URL='https://odnmjlwsiqaudnkydryc.supabase.co';
const SUPABASE_PUBLISHABLE_KEY='sb_publishable_vTTAUQOPPvZbFTJM0U8CAg_n5wACTJ-';
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY);
let currentUser=null, currentRole='user';

async function refreshSession(){
  const {data:{session}}=await sb.auth.getSession();
  currentUser=session?.user||null;
  currentRole='user';
  if(currentUser){
    const {data,error}=await sb.from('profiles').select('role,display_name').eq('id',currentUser.id).single();
    if(!error && data) currentRole=data.role||'user';
    document.querySelector('.demo-note').textContent=`Connecté : ${currentUser.email}. Votre compte est protégé par Supabase.`;
    document.getElementById('adminNav').style.display=currentRole==='admin'?'':'none';
  } else {
    document.querySelector('.demo-note').textContent='Authentification sécurisée via Supabase.';
    document.getElementById('adminNav').style.display='none';
  }
}
document.getElementById('openLogin').onclick=()=>show('authScreen');
document.getElementById('homeLink').onclick=e=>{e.preventDefault();show('homeScreen')};
document.querySelectorAll('.nav-item[data-screen]').forEach(b=>b.onclick=()=>show(b.dataset.screen));
document.getElementById('adminNav').onclick=async()=>{
  await refreshSession();
  if(!currentUser){note('Connectez-vous d’abord.');show('authScreen');return}
  if(currentRole!=='admin'){note('Accès réservé à l’administrateur.');return}
  show('adminScreen');
};
document.getElementById('adminBack').onclick=()=>show('homeScreen');
document.getElementById('showSignup').onclick=()=>{document.getElementById('loginForm').style.display='none';document.getElementById('signupForm').style.display='block'};
document.getElementById('showLogin').onclick=()=>{document.getElementById('signupForm').style.display='none';document.getElementById('loginForm').style.display='block'};

document.getElementById('loginBtn').onclick=async()=>{
  const email=document.getElementById('loginEmail').value.trim();
  const password=document.getElementById('loginPass').value;
  if(!email||!password){note('Entrez votre e-mail et mot de passe.');return}
  const {error}=await sb.auth.signInWithPassword({email,password});
  if(error){note(error.message);return}
  await refreshSession();
  note('Connexion réussie.');
  show('homeScreen');
};
document.getElementById('signupBtn').onclick=async()=>{
  const name=document.getElementById('signupName').value.trim();
  const email=document.getElementById('signupEmail').value.trim();
  const password=document.getElementById('signupPass').value;
  if(!name||!email||password.length<8){note('Nom, e-mail et mot de passe (8 caractères minimum) requis.');return}
  const {data,error}=await sb.auth.signUp({email,password,options:{data:{display_name:name}}});
  if(error){note(error.message);return}
  if(data.session){await refreshSession();show('homeScreen');note('Compte créé et connecté.')}
  else note('Compte créé. Vérifiez votre e-mail pour confirmer l’inscription.');
};
document.getElementById('serverInfo').onclick=()=>note('La gestion sécurisée des serveurs sera activée après déploiement de la fonction backend.');
document.querySelectorAll('[data-msg]').forEach(b=>b.onclick=()=>note(b.dataset.msg));
sb.auth.onAuthStateChange(()=>{setTimeout(refreshSession,0)});
refreshSession();
