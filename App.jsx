import React from 'react';
import { useMemo, useState } from 'react';
import { ArrowDown, ArrowDownRight, ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, Code2, ExternalLink, Globe2, Layers3, LockKeyhole, Menu, Pencil, Plus, Search, Sparkles, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';

const initialProjects = [
  { id: 1, title: 'Casa Nómada', category: 'Diseño web', date: 'OCT 2026', desc: 'Un refugio digital para quienes sienten que el hogar puede estar en cualquier parte.', url: 'https://ejemplo.com', image: 'https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1300&q=85', color: 'sage', featured: true },
  { id: 2, title: 'Café de Barrio', category: 'E-commerce', date: 'AGO 2026', desc: 'El ritual del café de especialidad, servido con calma desde una pequeña tienda online.', url: 'https://ejemplo.com', image: 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1100&q=85', color: 'rose' },
  { id: 3, title: 'Pausa Studio', category: 'Identidad & web', date: 'JUN 2026', desc: 'Una identidad visual luminosa para un estudio de bienestar en el centro de la ciudad.', url: 'https://ejemplo.com', image: 'https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?auto=format&fit=crop&w=1100&q=85', color: 'blue' },
  { id: 4, title: 'Atlas Botánico', category: 'Experimento', date: 'MAR 2026', desc: 'Una pequeña enciclopedia digital para explorar las plantas que nos rodean.', url: 'https://ejemplo.com', image: 'https://images.unsplash.com/photo-1485955900006-10f4d324d411?auto=format&fit=crop&w=1100&q=85', color: 'yellow' },
];

function App() {
  const [projects, setProjects] = useState(() => { try { return JSON.parse(localStorage.getItem('portfolio-projects')) || initialProjects; } catch { return initialProjects; } });
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);
  const [editingProject, setEditingProject] = useState(null);
  const [imageData, setImageData] = useState('');
  const [preview, setPreview] = useState(null);
  const [admin, setAdmin] = useState(false);
  const [menu, setMenu] = useState(false);
  const [apiConfigured] = useState(Boolean(import.meta.env.VITE_API_URL));
  const [credentials, setCredentials] = useState(null);
  const [apiProjects, setApiProjects] = useState(false);
  const [apiStatus, setApiStatus] = useState(import.meta.env.VITE_API_URL ? 'loading' : 'demo');
  const apiUrl = import.meta.env.VITE_API_URL;
  useEffect(() => {
    if (!apiUrl) { setApiStatus('demo'); return; }
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 10000);
    setApiStatus('loading');
    fetch(`${apiUrl}/api/projects`, { signal: controller.signal })
      .then(r => { if (!r.ok) throw new Error('API no disponible'); return r.json(); })
      .then(data => {
        setProjects(data.map((p, i) => ({ ...p, desc: p.description, date: p.date || p.createdAt, color: ['sage', 'rose', 'blue', 'yellow'][i % 4] })));
        setApiProjects(true);
        setApiStatus('connected');
      })
      .catch(() => { setProjects([]); setApiStatus('error'); })
      .finally(() => window.clearTimeout(timeout));
    return () => { controller.abort(); window.clearTimeout(timeout); };
  }, [apiUrl]);
  const filtered = useMemo(() => projects.filter(p => `${p.title} ${p.category} ${p.desc}`.toLowerCase().includes(query.toLowerCase())), [projects, query]);
  const save = next => { setProjects(next); localStorage.setItem('portfolio-projects', JSON.stringify(next)); };
  const addProject = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    delete data.imageFile;
    const entry = { ...data, image: imageData, description: data.desc, date: new Date().toLocaleDateString('es-CO', { month: 'short', year: 'numeric' }).toUpperCase() }; delete entry.desc;
    if (apiProjects && credentials) {
      try {
        const response = await fetch(`${apiUrl}/api/projects`,
          { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Basic ${btoa(`${credentials.username}:${credentials.password}`)}` }, body: JSON.stringify(entry) });
        if (!response.ok)
          throw Error('No se pudo publicar el proyecto. Revisa las credenciales y los campos.');
        const created = await response.json();
        setProjects([{ ...created, desc: created.description, date: created.date || created.createdAt, color: ['sage', 'rose', 'blue', 'yellow'][projects.length % 4] }, ...projects]); setModal(null);
      } catch (error) {
        alert(error.message || 'No se pudo conectar con la API.');
      } return;
    }
    save([{ ...entry, desc: entry.description, id: Date.now(), color: ['sage', 'rose', 'blue', 'yellow'][projects.length % 4] }, ...projects]); setModal(null);
  };
  const updateProject = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const payload = { title: data.title, category: data.category, description: data.desc, url: data.url, image: imageData };
    if (apiProjects && credentials) {
      try {
        const response = await fetch(`${apiUrl}/api/projects/${editingProject.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Basic ${btoa(`${credentials.username}:${credentials.password}`)}` },
          body: JSON.stringify(payload),
        });
        if (!response.ok) throw Error('No se pudo guardar el proyecto.');
        const updated = await response.json();
        setProjects(projects.map(p => p.id === updated.id ? { ...updated, desc: updated.description, date: updated.date || updated.createdAt, color: editingProject.color } : p));
      } catch (error) { alert(error.message || 'No se pudo conectar con la API.'); return; }
    } else {
      save(projects.map(p => p.id === editingProject.id ? { ...p, ...payload, desc: payload.description } : p));
    }
    setEditingProject(null);
    setModal(null);
  };
  const deleteProject = async project => {
    if (!window.confirm(`¿Seguro que quieres eliminar “${project.title}”? Esta acción no se puede deshacer.`)) return;
    if (apiProjects && credentials) {
      try {
        const response = await fetch(`${apiUrl}/api/projects/${project.id}`, {
          method: 'DELETE',
          headers: { Authorization: `Basic ${btoa(`${credentials.username}:${credentials.password}`)}` },
        });
        if (!response.ok) throw Error('No se pudo eliminar el proyecto.');
      } catch (error) { alert(error.message || 'No se pudo conectar con la API.'); return; }
    }
    save(projects.filter(p => p.id !== project.id));
  };
  const openAddProject = () => { setEditingProject(null); setImageData(''); setModal('add'); };
  const openEditProject = project => { setEditingProject(project); setImageData(project.image || ''); setModal('edit'); };
  const handleImageChange = e => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { alert('Selecciona un archivo de imagen.'); e.target.value = ''; return; }
    if (file.size > 3 * 1024 * 1024) { alert('La imagen debe pesar máximo 3 MB.'); e.target.value = ''; return; }
    const reader = new FileReader();
    reader.onload = () => setImageData(String(reader.result));
    reader.onerror = () => alert('No se pudo leer la imagen.');
    reader.readAsDataURL(file);
  };
  const nav = <>
    <a href="#proyectos" onClick={() => setMenu(false)}>Proyectos <span>04</span></a>
    <a href="#sobre-mi" onClick={() => setMenu(false)}>Sobre mí</a>
    <a href="mailto:danielagudeloag@outlook.com">Contacto <ArrowUpRight size={14} /></a>
    <a href="https://wa.me/573185168801?text=Hola%2C%20vi%20tu%20portafolio">Mi numero <ArrowUpRight size={14} /></a>
  </>;
  return <>
    <header className="topbar">
      <a className="wordmark" href="#inicio">
        <span className="brand-mark"><Sparkles size={15} /></span> Daniel Agudelo
        <span className="wordmark-light">.digital</span>
      </a>
      <nav className={menu ? 'nav open' : 'nav'}>{nav}</nav>
      <div className="top-actions">
        <span className="availability"><i /> Disponible para proyectos</span>
        <button className="mobile-menu" aria-label="Abrir menú" onClick={() => setMenu(!menu)}>{menu ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>
    </header>
    <main id="inicio">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" /> PORTAFOLIO INDEPENDIENTE
            <span className="eyebrow-year">2026</span>
          </div>
          <h1>Ideas que se plasman, encuentran<br />su lugar <em> en internet.</em></h1>
          <p className="hero-desc">Hola, soy Daniel Agudelo. Desarrollo y construyo experiencias digitales con intención, curiosidad y un poco de café.</p>
          <a className="hero-cta" href="#proyectos">Explorar proyectos <ArrowDown size={16} /></a>
        </div>
        <div className="hero-art">
          <div className="art-note">
            <span>UNA COLECCIÓN<br />EN PROGRESO</span>
            <ArrowDownRight size={20} />
          </div>
          <div className="art-frame">
            <img src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=1100&q=85" alt="Espacio de trabajo creativo bañado por la luz del sol" />
            <div className="art-sticker">
              <span>CREAR<br />CON CALMA</span>
              <Sparkles size={18} />
            </div>
          </div>
          <span className="art-caption">ESTUDIO PERSONAL · BOGOTÁ, CO</span>
          <span className="art-index">01 / 04</span>
        </div>
        <div className="hero-bottom">
          <span>DISEÑO DIGITAL, HECHO CON CURIOSIDAD</span>
          <span>DESLIZA PARA DESCUBRIR <ArrowDown size={13} /></span>
        </div>
      </section>
      <section className="projects section" id="proyectos">
        <div className="section-heading">
          <div>
            <div className="eyebrow">
              <span className="eyebrow-line" /> EL TRABAJO
            </div>
            <h2>Una selección de <em>ideas.</em></h2>
          </div>
          <p>Cada proyecto es una oportunidad para aprender algo nuevo y hacerlo realidad.</p>
        </div>
        <div className="project-toolbar">
          <div className="project-count">
            <span>01</span> — <span>{String(filtered.length).padStart(2, '0')}</span> PROYECTOS
          </div>
          <div className="project-tools">
            <span className={`api-status ${apiStatus}`}>
              {apiStatus === 'connected' ? 'Backend conectado' : apiStatus === 'loading' ? 'Conectando…' : apiStatus === 'error' ? 'Backend sin conexión' : 'Modo de demostración'}
            </span>
            <button className="add-project-button" onClick={() => admin ? openAddProject() : setModal('login')}>
              <Plus size={15} /> {admin ? 'Agregar proyecto' : 'Administrar proyectos'}
            </button>
            <label className="search"><Search size={15} />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar proyecto" />
              <kbd>⌘ K</kbd></label>
          </div>
        </div>
        <div className="project-grid">
          {filtered.map((p, i) =>
            <article className={`project-card ${p.featured && i === 0 ? 'featured' : ''}`} key={p.id}>
              <button className={`project-image ${p.color}`} onClick={() => setPreview(p)} aria-label={`Vista previa de ${p.title}`}>
                {p.image && <img src={p.image} alt={`Vista previa de ${p.title}`} />}
                <span className="image-overlay">
                  <span>VER PROYECTO <ArrowUpRight size={16} /></span>
                </span>
                <span className="project-num">{String(i + 1).padStart(2, '0')}</span>
              </button>
              <div className="project-info">
                <div>
                  <div className="project-meta">{p.category}
                    <span>·</span> {p.date}
                  </div>
                  <h3>{p.title}</h3><p>{p.desc}</p>
                </div>
                <button className="round-arrow" aria-label={`Vista previa de ${p.title}`} onClick={() => setPreview(p)}><ArrowUpRight size={18} /></button>
                {admin && <div className="project-admin-actions">
                  <button aria-label={`Editar ${p.title}`} title="Editar proyecto" onClick={() => openEditProject(p)}><Pencil size={15} /></button>
                  <button aria-label={`Eliminar ${p.title}`} title="Eliminar proyecto" onClick={() => deleteProject(p)}><Trash2 size={15} /></button>
                </div>}
              </div>
            </article>
          )}{admin &&
            <button className="add-card" onClick={openAddProject}>
              <span className="add-circle"><Plus size={21} /></span>
              <strong>Una idea nueva</strong>
              <span>Agrega un proyecto a tu colección</span>
            </button>}
        </div>
        {filtered.length === 0 && (query ? <div className="empty">No hay proyectos que coincidan con “{query}”.</div> : apiStatus === 'error' ? <div className="empty">No se pudo cargar la lista. Revisa que Spring Boot esté ejecutándose.</div> : <div className="empty">Aún no hay proyectos publicados. <button className="add-first-project" onClick={() => admin ? openAddProject() : setModal('login')}>Agregar el primero <ArrowRight size={14} /></button></div>)}
      </section>
      <section className="about section" id="sobre-mi">
        <div className="about-label">
          <div className="about-image">
            <span className="eyebrow-line" /> UN POCO SOBRE MÍ
          </div>

          <div className="about-image">
            <img className="about-photo" src="/mamado2.jpg" alt="Retrato de Daniel" />
          </div>
        </div>
        <div className="about-content">
          <h2>Me gusta crear herramientas<br />que <em>construyen al mundo.</em></h2>
          <div className="about-bottom">
            <p>Conecto desarrollo y construyo tecnología para ayudar a grandes ideas a encontrar su lugar en el mundo digital. Este espacio es mi cuaderno abierto: proyectos, experimentos y cosas que quiero recordar.</p>
            <a className="text-link" href="mailto:danielagudeloag@outlook.com">Cuéntame tu idea <ArrowUpRight size={16} /></a>
          </div>
        </div>
        <div className="about-doodle"><Code2 size={25} />
          <span>DESAROLLADO Y ARMADO<br />CON CURIOSIDAD</span>
        </div>
      </section>
      <section className="contact">
        <div className="eyebrow">
          <span className="eyebrow-line" /> ¿TIENES ALGO EN MENTE?
        </div>
        <h2>Hagamos algo<br /><em>con sentido.</em></h2>
        <a href="https://wa.me/573185168801?text=Hola%2C%20vi%20tu%20portafolio" className="contact-link">Hablemos <ArrowUpRight size={17} /></a>
        <span className="contact-spark">✳</span>
      </section>
    </main>
    <footer>
      <a className="wordmark" href="#inicio"><span className="brand-mark">
        <Sparkles size={15} /></span> Daniel Agudelo<span className="wordmark-light">.digital</span>
      </a>
      <span>UN ESPACIO EN INTERNET, HECHO CON INTENCIÓN.</span>
      <div>
        <span>© 2026</span>
        <button className="admin-trigger" title="Administración" onClick={() => setModal('login')}><LockKeyhole size={14} /></button>
        <a href="#inicio" className="to-top">VOLVER ARRIBA ↑</a>
      </div>
    </footer>
    {modal === 'login' && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setModal(null)}>
      <div className="modal">
        <button className="modal-close" onClick={() => setModal(null)}><X size={19} /></button>
        {admin ? <><div className="eyebrow"><span className="eyebrow-line" /> PANEL DE CONTROL
        </div>
          <h2>Hola, Daniel Agudelo.</h2>
          <p className="modal-intro">Tu colección tiene {projects.length} proyectos.</p>
          <button className="submit-button" onClick={() => { setAdmin(false); setCredentials(null); setModal(null); }}>Cerrar sesión <ArrowRight size={16} /></button>
          <button className="submit-button secondary" onClick={openAddProject}><Plus size={16} /> Agregar proyecto</button>
        </> : <>
          <div className="eyebrow">
            <span className="eyebrow-line" /> ACCESO PRIVADO
          </div>
          <h2>Qué bueno verte.</h2>
          <p className="modal-intro">Ingresa para gestionar tus proyectos.</p>
          <form onSubmit={async e => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            const auth = { username: fd.get('username'), password: fd.get('password') };
            if (apiUrl) {
              try {
                const r = await fetch(`${apiUrl}/api/projects`, {
                  headers: {
                    Authorization: `Basic ${btoa(`${auth.username}:${auth.password}`)}`
                  }
                });
                if (!r.ok) throw Error('Usuario o contraseña incorrectos.');
                const data = await r.json(); setProjects(data); setApiProjects(true); setCredentials(auth);
              }
              catch (error) {
                alert(error.message || 'No se pudo conectar con la API.'); return;
              }
            }
            setAdmin(true); setModal(null);
          }
          }>
            <label>
              Usuario
              <input required name="username" placeholder="Tu usuario" autoComplete="username" />
            </label>
            <label>
              Contraseña
              <input required type="password" name="password" placeholder="Tu contraseña" autoComplete="current-password" />
            </label>
            <button className="submit-button" type="submit">Entrar al panel <ArrowRight size={16} /></button>
            <small className="demo-hint">{apiConfigured ? 'Acceso seguro a tu cuenta de administración.' : 'Vista de demostración. Configura VITE_API_URL para activar la autenticación.'}</small>
          </form></>}
      </div>
    </div>}
    {(modal === 'add' || modal === 'edit') && <div className="modal-backdrop" onMouseDown={e => e.target === e.currentTarget && setModal(null)}>
      <div className="modal">
        <button className="modal-close" onClick={() => setModal(null)}><X size={19} /></button>
        <div className="eyebrow">
          <span className="eyebrow-line" /> {modal === 'edit' ? 'EDITAR PROYECTO' : 'NUEVO PROYECTO'}
        </div>
        <h2>{modal === 'edit' ? 'Editar proyecto.' : 'Una idea nueva.'}</h2>
        <p className="modal-intro">Comparte algo que hiciste con el mundo.</p>
        <form onSubmit={modal === 'edit' ? updateProject : addProject}>
          <label>
            Nombre
            <input required name="title" defaultValue={editingProject?.title || ""} placeholder="Mi próximo proyecto" />
          </label>
          <label>
            Categoría
            <input required name="category" defaultValue={editingProject?.category || ""} placeholder="Diseño web" />
          </label>
          <label>
            Descripción
            <textarea required name="desc" defaultValue={editingProject?.desc || editingProject?.description || ""} placeholder="¿Qué hace especial este proyecto?" rows="3" />
          </label>
          <label>
            Enlace de la página
            <input required type="url" name="url" defaultValue={editingProject?.url || ""} placeholder="https://tupagina.com" />
          </label>
          <label>
            Imagen desde tu equipo (máximo 3 MB)
            <input type="file" name="imageFile" accept="image/*" onChange={handleImageChange} />
          </label>
          {imageData && <div className="image-upload-preview"><img src={imageData} alt="Vista previa de la imagen" /><button type="button" onClick={() => setImageData('')}>Quitar imagen</button></div>}
          <button className="submit-button" type="submit">{modal === 'edit' ? 'Guardar cambios' : 'Publicar proyecto'} <ArrowRight size={16} /></button>
        </form>
      </div>
    </div>}
    {preview && <div className="preview-backdrop" onMouseDown={e => e.target === e.currentTarget && setPreview(null)}>
      <div className="preview-modal">
        <div className="preview-bar">
          <button onClick={() => setPreview(null)}><ArrowLeft size={16} /> VOLVER A PROYECTOS</button>
          <span>VISTA PREVIA <span>·</span> {preview.title}</span>
          <a href={preview.url} target="_blank" rel="noreferrer">ABRIR SITIO <ExternalLink size={14} /></a>
        </div>
        <div className="preview-viewport">
          <div className="browser-bar">
            <div>
              <i /><i /><i />
            </div>
            <span><LockKeyhole size={11} /> {preview.url?.replace(/^https?:\/\//, '')}</span><ArrowUpRight size={14} />
          </div>
          <iframe className="live-preview" src={preview.url} title={`Vista previa de ${preview.title}`} referrerPolicy="no-referrer" />
          <div className="preview-fallback">
            <span>Si el sitio no permite la vista previa integrada,</span>
            <a href={preview.url} target="_blank" rel="noreferrer">ábrelo en una pestaña nueva <ExternalLink size={12} /></a>
          </div>
        </div>
      </div>
    </div>}
  </>;
}

export default App;
