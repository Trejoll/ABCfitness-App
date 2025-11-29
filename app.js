// FitPro Mixed PRO - app.js
// SPA-like behavior with localStorage persistence and Chart.js charts

// Utilities
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const uid = (p='id') => p+'_'+Math.random().toString(36).slice(2,9);
const now = () => new Date().toISOString();

// Initial seed data
(function seed(){
  if(!localStorage.getItem('users')){
    localStorage.setItem('users', JSON.stringify([
      {id:uid('u'),name:'Atleta Demo',email:'atleta@demo.com',pass:'123456',role:'Atleta'},
      {id:uid('u'),name:'Instructor Demo',email:'inst@demo.com',pass:'123456',role:'Instructor'},
      {id:uid('u'),name:'Creador Demo',email:'creator@demo.com',pass:'123456',role:'Creador'}
    ]));
  }
  if(!localStorage.getItem('gyms')) localStorage.setItem('gyms', JSON.stringify([
    {id:uid('g'),nombre:'Gym Centro',direccion:'Av Principal 100',ciudad:'Ciudad'}
  ]));
  if(!localStorage.getItem('instructors')) localStorage.setItem('instructors', JSON.stringify([
    {id:uid('i'),nombre:'Pedro Ruiz',especialidad:'Fuerza',rutinas:[{titulo:'Rutina A', descripcion:'Fuerza Maxima'},{titulo:'Rutina B', descripcion:'Cardio Ligero'}]} // Ejemplo de rutina
  ]));
  if(!localStorage.getItem('messages')) localStorage.setItem('messages', JSON.stringify([]));
  if(!localStorage.getItem('weights')) localStorage.setItem('weights', JSON.stringify([
    {id:uid('w'),userId: JSON.parse(localStorage.getItem('users'))[0].id, kg: 75.5, date: '2025-10-01T10:00:00Z'},
    {id:uid('w'),userId: JSON.parse(localStorage.getItem('users'))[0].id, kg: 74.9, date: '2025-10-08T10:00:00Z'},
    {id:uid('w'),userId: JSON.parse(localStorage.getItem('users'))[0].id, kg: 74.5, date: '2025-10-15T10:00:00Z'},
    {id:uid('w'),userId: JSON.parse(localStorage.getItem('users'))[0].id, kg: 73.8, date: '2025-10-22T10:00:00Z'},
  ]));
})();

// State
let currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
let selectedContact = null;
let weightChart = null;

// Navigation
function showView(viewId){
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  const v = document.getElementById('view-'+viewId) || document.getElementById('view-'+viewId.toLowerCase());
  if(v) v.classList.add('active');
  // Se corrigió la selección de título para ser más robusta
  let titleText = document.querySelector('#view-'+viewId+' h3')?.textContent || document.querySelector('#view-'+viewId.toLowerCase()+' h3')?.textContent || 'FitPro';
  if (viewId === 'profile') titleText = 'Rendimiento y Progreso';
  if (viewId === 'home') titleText = 'Bienvenido';

  $('#page-title').textContent = titleText;

  // Toggle sidebar visibility on mobile
  if (window.innerWidth < 992) {
    document.querySelector('.sidebar').classList.add('hidden-mobile');
  }
}

// Sidebar buttons
$$('.nav-btn').forEach(b=>{
  b.addEventListener('click', ()=> {
    $$('.nav-btn').forEach(btn => btn.classList.remove('active'));
    b.classList.add('active');
    const view = b.dataset.view;
    showView(view);
    renderCurrentView(); 
  });
});

// Menu toggle (mobile)
$('#menu-toggle')?.addEventListener('click', ()=> {
  document.querySelector('.sidebar').classList.toggle('hidden-mobile');
});

// Auth modals
$('#open-login').addEventListener('click', ()=> openModal(loginTemplate()));
$('#open-register').addEventListener('click', ()=> openModal(registerTemplate()));
$('#modal-close').addEventListener('click', closeModal);

// Modal helpers
function openModal(html){
  $('#modal-body').innerHTML = html;
  $('#modal').classList.remove('hidden');
  $('#modal').classList.add('active');
  document.body.classList.add('modal-open'); 
}
function closeModal(){
  $('#modal-body').innerHTML = '';
  $('#modal').classList.add('hidden');
  $('#modal').classList.remove('active');
  document.body.classList.remove('modal-open');
}

// Templates (same as before, now with correct labels)
function loginTemplate(){
  return `
    <h3>Iniciar sesión</h3>
    <div style="display:grid;gap:12px">
      <input id="li-email" placeholder="Email" type="email" />
      <input id="li-pass" placeholder="Contraseña" type="password" />
      <div style="display:flex;gap:10px;justify-content:flex-end; margin-top: 10px;">
        <button class="btn outline" id="btn-cancel-login">Cancelar</button>
        <button class="btn primary" id="btn-do-login"><i class="fas fa-sign-in-alt"></i> Entrar</button>
      </div>
    </div>
  `;
}
function registerTemplate(){
  return `
    <h3>Crear cuenta</h3>
    <div style="display:grid;gap:12px">
      <input id="r-name" placeholder="Nombre completo" type="text" />
      <input id="r-email" placeholder="Email" type="email" />
      <input id="r-pass" placeholder="Contraseña" type="password" />
      <select id="r-role">
        <option value="Atleta">Atleta</option>
        <option value="Instructor">Instructor</option>
        <option value="Creador">Creador (Admin)</option>
      </select>
      <div style="display:flex;gap:10px;justify-content:flex-end; margin-top: 10px;">
        <button class="btn outline" id="btn-cancel-reg">Cancelar</button>
        <button class="btn primary" id="btn-do-register"><i class="fas fa-user-plus"></i> Crear</button>
      </div>
    </div>
  `;
}

// Modal events (delegated)
document.addEventListener('click', (e)=>{
  if(e.target.id === 'btn-do-login' || e.target.closest('#btn-do-login')){
    const email = $('#li-email').value.trim();
    const pass = $('#li-pass').value;
    doLogin(email,pass);
  }
  if(e.target.id === 'btn-cancel-login') closeModal();
  if(e.target.id === 'btn-do-register' || e.target.closest('#btn-do-register')){
    const name = $('#r-name').value.trim();
    const email = $('#r-email').value.trim();
    const pass = $('#r-pass').value;
    const role = $('#r-role').value;
    doRegister({name,email,pass,role});
  }
  if(e.target.id === 'btn-cancel-reg') closeModal();
});

// Auth functions
function doRegister({name,email,pass,role}){
  if(!name||!email||!pass){ alert('Completa todos los campos'); return; }
  const users = JSON.parse(localStorage.getItem('users'));
  if(users.find(u=>u.email.toLowerCase()===email.toLowerCase())){ alert('Email ya registrado'); return; }
  const user = {id:uid('u'),name,email,pass,role};
  users.push(user);
  localStorage.setItem('users', JSON.stringify(users));
  alert('Cuenta creada con éxito. Ahora puedes iniciar sesión.');
  closeModal();
}

function doLogin(email,pass){
  const users = JSON.parse(localStorage.getItem('users'));
  const u = users.find(x=>x.email===email && x.pass===pass);
  if(!u){ alert('Credenciales inválidas. Por favor, verifica tu email y contraseña.'); return; }
  currentUser = u;
  localStorage.setItem('currentUser', JSON.stringify(u));
  $('#user-badge').textContent = u.name;
  $('#logout-btn').classList.remove('hidden');
  closeModal();
  showView('dashboard');
  
  // Set active class for dashboard button
  $$('.nav-btn').forEach(btn => btn.classList.remove('active'));
  $('[data-view="dashboard"]').classList.add('active');

  renderCurrentView();
}

// Logout
$('#logout-btn').addEventListener('click', ()=>{
  currentUser = null;
  localStorage.removeItem('currentUser');
  $('#user-badge').textContent = 'Invitado';
  $('#logout-btn').classList.add('hidden');
  
  $$('.nav-btn').forEach(btn => btn.classList.remove('active'));
  $('[data-view="home"]').classList.add('active');

  showView('home');
  renderCurrentView();
});

// Render views main (Auth Guard, and role-based logic)
function renderCurrentView(){
  const active = document.querySelector('.view.active');
  if(!active) return;
  const id = active.id;

  // Redireccionar si no hay usuario logueado en vistas restringidas
  if (!currentUser && ['view-dashboard', 'view-gyms', 'view-instructors', 'view-messages', 'view-profile'].includes(id)) { 
      showView('home'); 
      return; 
  }

  // Lógica para ocultar/mostrar botones de navegación basados en el rol
  const isAthlete = currentUser && currentUser.role === 'Atleta';
  const adminViews = ['view-gyms', 'view-instructors'];
  
  adminViews.forEach(view => {
      const btn = $('[data-view="'+view.replace('view-','')+'"]');
      if (btn) {
          if (isAthlete && view !== 'view-messages') {
              // Los atletas ven gimnasios e instructores, pero sin CRUD
              btn.classList.remove('hidden'); 
          } else if (isAthlete && view === 'view-messages') {
              // Mensajes es visible para todos (Atleta incluido)
              btn.classList.remove('hidden'); 
          } else if (!isAthlete) {
              // Instructores/Creadores ven todas las vistas
              btn.classList.remove('hidden');
          }
      }
  });

  if(id === 'view-dashboard'){
    renderDashboard();
  } else if(id === 'view-gyms'){
    renderGyms();
  } else if(id === 'view-instructors'){
    renderInstructors();
  } else if(id === 'view-messages'){
    renderMessages();
  } else if(id === 'view-profile'){
    renderProfile(); // Rendimiento: Peso y Gráfico
  }
}

// DASHBOARD (Now role-specific: Athlete Menu or Admin Summary)
function renderDashboard(){
  if (!currentUser) return;
  const contentDiv = $('#role-specific-dashboard');
  const title = $('#view-dashboard h3');
  const isAthlete = currentUser.role === 'Atleta';

  if(isAthlete){
    title.textContent = 'Panel de Atleta: Mis Funciones';
    // Implementación del menú de 3 opciones para Atletas: GYM, RENDIMIENTO, MENSAJE
    const menuHtml = `
      <div class="card athlete-card" data-view="gyms">
        <i class="fas fa-map-marker-alt icon-large" style="color: var(--primary-green);"></i>
        <h3>GYM (Ubicación)</h3>
        <p>Encuentra gimnasios registrados y explora instructores/rutinas.</p>
        <button class="btn outline small" data-view="gyms"><i class="fas fa-arrow-right"></i> Ir a GYM</button>
      </div>
      <div class="card athlete-card" data-view="profile">
        <i class="fas fa-chart-bar icon-large" style="color: var(--primary-green);"></i>
        <h3>RENDIMIENTO</h3>
        <p>Registra tu peso y visualiza tu progreso con gráficas detalladas.</p>
        <button class="btn outline small" data-view="profile"><i class="fas fa-arrow-right"></i> Ver Rendimiento</button>
      </div>
      <div class="card athlete-card" data-view="messages">
        <i class="fas fa-envelope icon-large" style="color: var(--primary-green);"></i>
        <h3>MENSAJE</h3>
        <p>Comunicación directa y personalizada con tus instructores.</p>
        <button class="btn outline small" data-view="messages"><i class="fas fa-arrow-right"></i> Ir a Mensajes</button>
      </div>
    `;
    contentDiv.innerHTML = menuHtml;
    contentDiv.className = 'grid athlete-menu-grid';

    // Add event listeners for the menu cards (delegated from the button)
    contentDiv.querySelectorAll('.athlete-card .btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation(); // Prevenir doble click si la tarjeta también tuviera listener
        const view = btn.dataset.view;
        // Update active nav button
        $$('.nav-btn').forEach(navBtn => navBtn.classList.remove('active'));
        $(`[data-view="${view}"]`).classList.add('active');
        
        showView(view);
        renderCurrentView();
      });
    });
    
  } else {
    // Dashboard para Instructor/Creador
    title.textContent = 'Panel de Administración';
    contentDiv.innerHTML = `
      <div class="card" style="grid-column: span 2;">
        <h3>Resumen Administrativo</h3>
        <p>Bienvenido, <strong>${currentUser.name}</strong>. Tu rol es: <strong>${currentUser.role}</strong>.</p>
        <p>Desde aquí puedes gestionar los elementos de la plataforma:</p>
        <ul style="list-style-type: disc; margin-left: 20px;">
            <li>Gimnasios: <strong>${JSON.parse(localStorage.getItem('gyms')||'[]').length}</strong> registrados.</li>
            <li>Instructores: <strong>${JSON.parse(localStorage.getItem('instructors')||'[]').length}</strong> registrados.</li>
            <li>Usuarios Atletas: <strong>${JSON.parse(localStorage.getItem('users')||'[]').filter(u => u.role === 'Atleta').length}</strong> registrados.</li>
        </ul>
        <button class="btn primary small" onclick="showView('gyms'); renderCurrentView(); $('[data-view=\"gyms\"]').classList.add('active');" style="margin-top: 15px;"><i class="fas fa-wrench"></i> Gestionar</button>
      </div>
    `;
    contentDiv.className = 'grid admin-summary-grid'; 
  }
}


// Gyms CRUD (Hide CRUD buttons for Athletes)
function renderGyms(){
  const ul = $('#list-gyms');
  ul.innerHTML = '';
  const gyms = JSON.parse(localStorage.getItem('gyms')||'[]');
  const tpl = document.getElementById('tpl-gym-item');
  const isAthlete = currentUser && currentUser.role === 'Atleta';
  
  // Ocultar/Mostrar el botón de agregar gimnasio
  const addBtn = $('#btn-add-gym');
  if (isAthlete) {
    addBtn.classList.add('hidden');
    $('#view-gyms h3').textContent = 'Gimnasios (Ubicación)';
  } else {
    addBtn.classList.remove('hidden');
    $('#view-gyms h3').textContent = 'Gimnasios (Administración)';
  }

  if (gyms.length === 0) {
      ul.innerHTML = `<li class="small" style="padding: 15px;">No hay gimnasios registrados en el sistema.</li>`;
      return;
  }
  
  gyms.forEach(g=>{
    const node = tpl.content.cloneNode(true);
    node.querySelector('.gym-name').textContent = g.nombre;
    node.querySelector('.gym-address').textContent = g.direccion + (g.ciudad ? ' • ' + g.ciudad : '');
    const li = node.querySelector('li');
    li.dataset.id = g.id;
    
    // Ocultar botones de CRUD si es Atleta
    if (isAthlete) {
        node.querySelector('.btn-edit-gym')?.classList.add('hidden');
        node.querySelector('.btn-delete-gym')?.classList.add('hidden');
    } else {
        node.querySelector('.btn-edit-gym')?.classList.remove('hidden');
        node.querySelector('.btn-delete-gym')?.classList.remove('hidden');
    }
    
    ul.appendChild(node);
  });
}

// Instructors CRUD (Hide CRUD buttons for Athletes)
function renderInstructors(){
  const ul = $('#list-instructors');
  ul.innerHTML = '';
  const list = JSON.parse(localStorage.getItem('instructors')||'[]');
  const tpl = document.getElementById('tpl-inst-item');
  const isAthlete = currentUser && currentUser.role === 'Atleta';

  // Ocultar/Mostrar el botón de agregar instructor
  const addBtn = $('#btn-add-inst');
  if (isAthlete) {
    addBtn.classList.add('hidden');
    $('#view-instructors h3').textContent = 'Instructores y Rutinas';
  } else {
    addBtn.classList.remove('hidden');
    $('#view-instructors h3').textContent = 'Instructores (Administración)';
  }

  if (list.length === 0) {
      ul.innerHTML = `<li class="small" style="padding: 15px;">No hay instructores registrados en el sistema.</li>`;
      return;
  }
  
  list.forEach(i=>{
    const node = tpl.content.cloneNode(true);
    node.querySelector('.inst-name').textContent = i.nombre;
    node.querySelector('.inst-spec').textContent = i.especialidad || 'General';
    const li = node.querySelector('li');
    li.dataset.id = i.id;
    
    // Ocultar botones de CRUD si es Atleta
    if (isAthlete) {
        node.querySelector('.btn-edit-inst')?.classList.add('hidden');
        node.querySelector('.btn-delete-inst')?.classList.add('hidden');
    } else {
        node.querySelector('.btn-edit-inst')?.classList.remove('hidden');
        node.querySelector('.btn-delete-inst')?.classList.remove('hidden');
    }
    
    ul.appendChild(node);
  });
}

// Delegated actions for lists (Added role checks for admin actions)
document.addEventListener('click', (e)=>{
  // Check for admin role before allowing edit/delete
  const isPermitted = currentUser && currentUser.role !== 'Atleta';
  
  // gyms edit/delete
  if(e.target.classList.contains('btn-edit-gym') && isPermitted){
    const id = e.target.closest('li').dataset.id;
    const gyms = JSON.parse(localStorage.getItem('gyms')||'[]');
    const g = gyms.find(x=>x.id===id);
    openModal(gymFormTemplate(g)); 
  }
  if(e.target.classList.contains('btn-delete-gym') && isPermitted){
    const id = e.target.closest('li').dataset.id;
    if(confirm('¿Estás seguro de que quieres eliminar este gimnasio?')){ deleteGym(id); renderGyms(); }
  }
  // inst actions
  if(e.target.classList.contains('btn-edit-inst') && isPermitted){
    const id = e.target.closest('li').dataset.id;
    const list = JSON.parse(localStorage.getItem('instructors')||'[]');
    const i = list.find(x=>x.id===id);
    openModal(instFormTemplate(i)); 
  }
  if(e.target.classList.contains('btn-delete-inst') && isPermitted){
    const id = e.target.closest('li').dataset.id;
    if(confirm('¿Estás seguro de que quieres eliminar este instructor?')){ deleteInstructor(id); renderInstructors(); }
  }
  if(e.target.classList.contains('btn-view-routines') || e.target.closest('.btn-view-routines')){
    // View routines is allowed for all roles (including Atleta)
    const id = e.target.closest('li').dataset.id;
    openModal(routinesTemplate(id));
  }
});

// Add gym/instructor buttons
$('#btn-add-gym').addEventListener('click', ()=> openModal(gymFormTemplate()));
$('#btn-add-inst').addEventListener('click', ()=> openModal(instFormTemplate()));

// Forms templates y CRUD handlers
function gymFormTemplate(g){
  const editId = g ? g.id : '';
  return `
    <h3>${g? 'Editar' : 'Agregar'} Gimnasio</h3>
    <div style="display:grid;gap:12px">
      <input id="g-nombre" placeholder="Nombre" value="${g?g.nombre:''}" type="text" />
      <input id="g-dir" placeholder="Dirección" value="${g?g.direccion:''}" type="text" />
      <input id="g-ciudad" placeholder="Ciudad" value="${g?g.ciudad:''}" type="text" />
      <div style="display:flex;gap:10px;justify-content:flex-end; margin-top: 10px;">
        <button class="btn outline" id="cancel-gym">Cancelar</button>
        <button class="btn primary" id="save-gym" data-edit-id="${editId}"><i class="fas fa-save"></i> ${g?'Guardar':'Crear'}</button>
      </div>
    </div>
  `;
}
function instFormTemplate(i){
  const editId = i ? i.id : '';
  return `
    <h3>${i? 'Editar' : 'Agregar'} Instructor</h3>
    <div style="display:grid;gap:12px">
      <input id="i-nombre" placeholder="Nombre" value="${i?i.nombre:''}" type="text" />
      <input id="i-spec" placeholder="Especialidad (Ej: Fuerza, Cardio)" value="${i?i.especialidad:''}" type="text" />
      <textarea id="i-desc" placeholder="Descripción (Opcional)">${i?i.descripcion||'' : ''}</textarea>
      <div style="display:flex;gap:10px;justify-content:flex-end; margin-top: 10px;">
        <button class="btn outline" id="cancel-inst">Cancelar</button>
        <button class="btn primary" id="save-inst" data-edit-id="${editId}"><i class="fas fa-save"></i> ${i?'Guardar':'Crear'}</button>
      </div>
    </div>
  `;
}
function routinesTemplate(instId){
  const list = JSON.parse(localStorage.getItem('instructors')||'[]');
  const inst = list.find(x=>x.id===instId);
  const rutinas = inst?.rutinas || [];
  const items = rutinas.map(r=>`<li class="list-item" style="display:block; margin-bottom: 8px;"><strong>${r.titulo}</strong><div class="small">${r.descripcion}</div></li>`).join('');
  return `
    <h3>Rutinas de ${inst?.nombre||'Instructor'}</h3>
    <p class="small" style="margin-top:-10px; margin-bottom: 15px;">Especialidad: ${inst?.especialidad || 'N/A'}</p>
    <ul class="list" style="margin-top: 0;">${items || '<li class="small">Este instructor no tiene rutinas registradas.</li>'}</ul>
    <div style="display:flex;gap:10px;justify-content:flex-end; border-top: 1px solid var(--border-color); padding-top: 15px; margin-top: 15px;">
      <button class="btn outline" id="close-routines">Cerrar</button>
    </div>
  `;
}
document.addEventListener('click', (e)=>{
  if(e.target.id === 'save-gym' || e.target.closest('#save-gym')){
    const nombre = $('#g-nombre').value.trim();
    const direccion = $('#g-dir').value.trim();
    const ciudad = $('#g-ciudad').value.trim();
    const gyms = JSON.parse(localStorage.getItem('gyms')||'[]');
    const editing = e.target.closest('#save-gym').dataset.editId;
    if(!nombre||!direccion||!ciudad){ alert('Completa todos los campos'); return; }
    if(editing){
      const g = gyms.find(x=>x.id===editing);
      if (g) { g.nombre = nombre; g.direccion = direccion; g.ciudad = ciudad; }
    } else { gyms.push({id:uid('g'),nombre,direccion,ciudad}); }
    localStorage.setItem('gyms', JSON.stringify(gyms));
    closeModal(); renderGyms();
  }
  if(e.target.id === 'cancel-gym') closeModal();
  
  if(e.target.id === 'save-inst' || e.target.closest('#save-inst')){
    const nombre = $('#i-nombre').value.trim();
    const spec = $('#i-spec').value.trim();
    const desc = $('#i-desc').value.trim();
    const list = JSON.parse(localStorage.getItem('instructors')||'[]');
    const editing = e.target.closest('#save-inst').dataset.editId;
    if(!nombre||!spec){ alert('Nombre y Especialidad son obligatorios'); return; }
    if(editing){
      const it = list.find(x=>x.id===editing);
      if (it) { it.nombre = nombre; it.especialidad = spec; it.descripcion = desc; }
    } else { list.push({id:uid('i'),nombre,especialidad:spec,descripcion:desc,rutinas:[]}); }
    localStorage.setItem('instructors', JSON.stringify(list));
    closeModal(); renderInstructors();
  }
  if(e.target.id === 'cancel-inst') closeModal();
  if(e.target.id === 'close-routines') closeModal();
});
function deleteGym(id){
  const gyms = JSON.parse(localStorage.getItem('gyms')||'[]').filter(g=>g.id!==id);
  localStorage.setItem('gyms', JSON.stringify(gyms));
}
function deleteInstructor(id){
  const list = JSON.parse(localStorage.getItem('instructors')||'[]').filter(i=>i.id!==id);
  localStorage.setItem('instructors', JSON.stringify(list));
}


// Messages (Chat functionality)
function renderMessages(){
  const contacts = JSON.parse(localStorage.getItem('instructors')||'[]');
  const cont = $('#chat-contacts');
  cont.innerHTML = '';
  if (!currentUser) { $('#chat-area').innerHTML = '<div class="small" style="text-align:center; padding: 50px;">Inicia sesión para usar la mensajería.</div>'; return; }
  
  // Si el contacto seleccionado ya no existe, resetear
  if(selectedContact && !contacts.some(c => c.id === selectedContact.id)) { selectedContact = null; }
  
  contacts.forEach(c=>{
    const btn = document.createElement('button');
    btn.className = 'nav-btn contact-btn';
    if (selectedContact && selectedContact.id === c.id) { btn.classList.add('active'); }
    btn.textContent = c.nombre;
    btn.onclick = ()=> { selectedContact = c; renderMessages(); };
    cont.appendChild(btn);
  });
  
  if (selectedContact) { 
      renderChat(); 
  } else {
      $('#chat-area').innerHTML = `
          <div style="text-align:center; padding: 50px;">
              <i class="fas fa-comments" style="font-size: 40px; color: var(--text-secondary); margin-bottom: 15px;"></i>
              <p class="small">Selecciona un instructor de la lista para iniciar la conversación.</p>
          </div>
      `;
      // Clear chat form input if it exists
      $('#chat-input').value = '';
  }
}

function renderChat(){
  if(!selectedContact || !currentUser) return;
  
  // Re-enable chat form
  $('#chat-area').innerHTML = `
    <h4 id="chat-contact-title" style="margin: 0 0 15px 0;">Chat con ${selectedContact.nombre}</h4>
    <div id="chat-messages" class="chat-messages"></div>
    <form id="chat-form" class="chat-form">
      <input id="chat-input" placeholder="Escribe un mensaje..." autocomplete="off" />
      <button class="btn primary" type="submit"><i class="fas fa-paper-plane"></i> Enviar</button>
    </form>
  `;

  const convId = [currentUser.id, selectedContact.id].sort().join('__');
  const convs = JSON.parse(localStorage.getItem('messages')||'[]');
  let conv = convs.find(c=>c.id===convId);
  
  // If no conversation exists, initialize it
  if(!conv){ 
    conv = {id:convId,participants:[currentUser.id, selectedContact.id],messages:[]}; 
    convs.push(conv); 
    localStorage.setItem('messages', JSON.stringify(convs)); 
  }
  
  const messages = conv.messages;
  
  const html = messages.map(m=>`<div style="margin-bottom:8px;text-align:${m.from===currentUser.id?'right':'left'}"><div class="card" style="display:inline-block;max-width:70%;">${m.text}</div></div>`).join('');
  $('#chat-messages').innerHTML = html || '<div class="small" style="text-align:center;">Sin mensajes. Sé el primero en saludar!</div>';
  
  // Scroll to bottom
  setTimeout(() => { $('#chat-messages').scrollTop = $('#chat-messages').scrollHeight; }, 0);
  
  $('#chat-form').onsubmit = (ev)=> {
    ev.preventDefault();
    const chatInput = $('#chat-input');
    const text = chatInput.value.trim();
    if(!text) return;
    
    // Find the current conversation to update
    const currentConvs = JSON.parse(localStorage.getItem('messages')||'[]');
    const currentConv = currentConvs.find(c=>c.id===convId);

    if (currentConv) {
        currentConv.messages.push({from:currentUser.id,to:selectedContact.id,text,date:now()});
        localStorage.setItem('messages', JSON.stringify(currentConvs));
        chatInput.value='';
        renderChat(); 
    }
  };
}


// Profile (Now RENDIMIENTO: Weight entry/history AND Chart - Progreso)
function renderProfile(){
  if(!currentUser){ $('#profile-content').innerHTML = '<p class="small">No has iniciado sesión.</p>'; return; }
  
  // Historial ordenado por fecha descendente (más nuevo primero)
  const weights = JSON.parse(localStorage.getItem('weights')||'[]')
    .filter(w=>w.userId===currentUser.id)
    .sort((a,b)=>new Date(b.date)-new Date(a.date)); 
    
  // 1. Renderizar la info de perfil y la sección de registro de peso (PESO)
  const html = `
    <p><strong>${currentUser.name}</strong> • <span class="small">${currentUser.role}</span></p>
    <div style="margin-top:20px">
      <h4 style="color: var(--primary-green);"><i class="fas fa-weight-hanging"></i> Registrar Peso (PESO)</h4>
      <div style="display:flex;gap:10px; margin-bottom: 20px;">
        <input id="p-kg" placeholder="kg" type="number" step="0.1" style="width:120px;"/>
        <button class="btn primary" id="save-weight"><i class="fas fa-save"></i> Guardar</button>
      </div>
      <h4 style="color: var(--primary-green);"><i class="fas fa-history"></i> Historial (Progreso: Tabla)</h4>
      <ul class="list">${weights.map(w=>`<li class="list-item flex-between" style="padding: 10px 15px;"><span>${new Date(w.date).toLocaleDateString()}</span><strong>${w.kg}</strong> kg</li>`).join('') || '<li class="small" style="padding: 10px 15px;">Sin registros de peso.</li>'}</ul>
    </div>
  `;
  $('#profile-content').innerHTML = html;
  
  // 2. Renderizar el Gráfico (PROGRESO)
  const weightsChartData = JSON.parse(localStorage.getItem('weights')||'[]')
    .filter(w=> currentUser && w.userId===currentUser.id)
    .sort((a,b)=> new Date(a.date)-new Date(b.date)); // Orden ascendente para la gráfica (cronológico)
    
  // Si no hay datos, usar un punto inicial
  const labels = weightsChartData.length > 0 ? weightsChartData.map(w=> new Date(w.date).toLocaleDateString()) : ['Inicio'];
  const data = weightsChartData.length > 0 ? weightsChartData.map(w=> w.kg) : [0];
  
  // Obtener el color verde del CSS para usarlo en la gráfica
  const primaryGreen = getComputedStyle(document.documentElement).getPropertyValue('--primary-green').trim() || '#00913f';
  const lightGreen = getComputedStyle(document.documentElement).getPropertyValue('--light-green').trim() || '#e6ffe6';


  const ctx = document.getElementById('chart-weight')?.getContext('2d');
  if(!ctx) return; 
  
  if(weightChart) {
    weightChart.destroy();
    weightChart = null; 
  }
  
  weightChart = new Chart(ctx, {
    type:'line',
    data:{
      labels: labels,
      datasets:[{
        label:'Peso corporal (kg)',
        data: data,
        fill: 'start', // Rellenar área bajo la línea
        backgroundColor: lightGreen, // Color de relleno
        borderColor: primaryGreen, // Color de la línea
        pointBackgroundColor: primaryGreen,
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: primaryGreen,
        pointStyle: 'circle',
        pointRadius: 5,
        pointHoverRadius: 7,
        tension:0.4, // Curva suave
        borderWidth: 3,
      }]
    },
    options:{
        responsive:true,
        maintainAspectRatio:false,
        scales: {
            y: {
                beginAtZero: false,
                title: {
                    display: true,
                    text: 'Peso (kg)',
                    color: primaryGreen
                },
                grid: {
                    color: 'rgba(0, 0, 0, 0.05)'
                }
            },
            x: {
                title: {
                    display: true,
                    text: 'Fecha de Registro',
                    color: primaryGreen
                },
                grid: {
                    color: 'rgba(0, 0, 0, 0.05)'
                }
            }
        },
        plugins: {
            legend: {
                display: false
            },
            title: {
                display: true,
                text: 'Evolución del Peso',
                font: {
                    size: 16
                },
                color: primaryGreen
            },
            tooltip: {
                backgroundColor: primaryGreen,
                titleColor: '#fff',
                bodyColor: '#fff',
                cornerRadius: 8,
                padding: 10,
            }
        }
    }
  });

  $('#summary-text').textContent = `Usuario: ${currentUser?currentUser.name:'-'} • Total de Registros: ${weightsChartData.length}`;
  
  // 3. Delegado para guardar el peso
  document.getElementById('save-weight')?.addEventListener('click', ()=>{
    const input = $('#p-kg');
    const v = parseFloat(input.value);
    
    if(isNaN(v) || v <= 0 || !currentUser){ 
        alert('Valor de peso inválido. Debe ser un número positivo.'); 
        return; 
    }
    
    const arr = JSON.parse(localStorage.getItem('weights')||'[]');
    arr.push({id:uid('w'),userId:currentUser.id,kg:v,date:now()});
    localStorage.setItem('weights', JSON.stringify(arr));
    
    alert('Peso registrado con éxito. Gráfica de progreso actualizada.');
    input.value = ''; // Clear input
    renderProfile(); // Re-renderizar perfil para actualizar historial y gráfica
  });
}

// initial load
function init(){
  if(currentUser){ 
    $('#user-badge').textContent = currentUser.name; 
    $('#logout-btn').classList.remove('hidden'); 
    showView('dashboard');
    $('[data-view="dashboard"]').classList.add('active');
  } else {
    showView('home');
    $('[data-view="home"]').classList.add('active');
  }
  renderCurrentView();
}
init();

// Expose some helpers for debugging
window._fitpro = {
  showView, renderGyms, renderInstructors, renderMessages, renderProfile, currentUser
};