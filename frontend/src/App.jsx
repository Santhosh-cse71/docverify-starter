import { useEffect, useState } from 'react'
import {
  ShieldCheck, LayoutDashboard, Files, Upload, ScanSearch, History,
  Users, Settings, Bell, Search, ChevronDown, FileText, FileImage,
  FileSpreadsheet, ArrowUpRight, MoreHorizontal, CheckCircle2, Clock3,
  AlertTriangle, Blocks, Plus, Menu, X, Trash2, LoaderCircle
} from 'lucide-react'

const navItems = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'My Documents', icon: Files },
  { label: 'Upload Document', icon: Upload },
  { label: 'Verify Document', icon: ScanSearch },
  { label: 'Verification History', icon: History },
]
const adminItems = [{ label: 'User Management', icon: Users }, { label: 'Admin Settings', icon: Settings }]

const acceptedExtensions = new Set([
  'csv', 'doc', 'docx', 'jpeg', 'jpg', 'pdf', 'png', 'ppt', 'pptx',
  'rtf', 'txt', 'xls', 'xlsx',
])

function App() {
  const [active, setActive] = useState('Overview')
  const [menuOpen, setMenuOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [apiStatus, setApiStatus] = useState('connecting')
  const [apiOutput, setApiOutput] = useState('Waiting for backend...')
  const [documents, setDocuments] = useState([])
  const [documentsLoading, setDocumentsLoading] = useState(true)
  const [documentsError, setDocumentsError] = useState('')
  const [selectedFiles, setSelectedFiles] = useState([])
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const [uploadSuccess, setUploadSuccess] = useState('')
  const filtered = documents.filter(d => d.name.toLowerCase().includes(query.toLowerCase()))
  const title = active === 'Overview' ? 'Overview' : active

  useEffect(() => {
    let ignore = false

    async function loadDocuments() {
      try {
        const response = await fetch('/api/documents')
        const data = await response.json()
        if (!response.ok) throw new Error(data.error || 'Could not load documents.')
        if (!ignore) setDocuments(data.documents)
      } catch (error) {
        if (!ignore) setDocumentsError(error.message)
      } finally {
        if (!ignore) setDocumentsLoading(false)
      }
    }

    loadDocuments()
    return () => { ignore = true }
  }, [])

  useEffect(() => {
    let ignore = false

    async function checkApiStatus() {
      try {
        const response = await fetch('/api/health')
        if (!response.ok) throw new Error(`Health check failed: ${response.status}`)
        const data = await response.json()
        if (!ignore) {
          setApiStatus(data.status === 'ok' ? 'connected' : 'disconnected')
          setApiOutput(JSON.stringify(data))
        }
      } catch {
        if (!ignore) {
          setApiStatus('disconnected')
          setApiOutput('Backend unavailable')
        }
      }
    }

    checkApiStatus()
    const intervalId = window.setInterval(checkApiStatus, 30000)
    return () => {
      ignore = true
      window.clearInterval(intervalId)
    }
  }, [])

  const networkConnected = apiStatus === 'connected'
  const networkLabel = networkConnected ? 'Network connected' : apiStatus === 'connecting' ? 'Connecting...' : 'Network disconnected'
  const networkDetail = networkConnected ? 'Connected' : apiStatus === 'connecting' ? 'Connecting' : 'Disconnected'

  function addFiles(fileList) {
    const incoming = Array.from(fileList)
    const invalid = incoming.filter(file => {
      const extension = file.name.split('.').pop().toLowerCase()
      return !acceptedExtensions.has(extension) || file.size > 20 * 1024 * 1024
    })
    const valid = incoming.filter(file => !invalid.includes(file))
    const combined = [...selectedFiles, ...valid].filter((file, index, files) =>
      files.findIndex(other => other.name === file.name && other.size === file.size && other.lastModified === file.lastModified) === index
    )

    if (combined.length > 5) {
      setUploadError('You can upload up to 5 files at a time.')
    } else if (invalid.length) {
      setUploadError('Some files were skipped. Choose a PDF, Office document, text, CSV, or image file up to 20 MB.')
    } else {
      setUploadError('')
    }
    setSelectedFiles(combined.slice(0, 5))
    setUploadSuccess('')
  }

  async function uploadFiles() {
    setUploading(true)
    setUploadError('')
    setUploadSuccess('')
    const formData = new FormData()
    selectedFiles.forEach(file => formData.append('files', file))

    try {
      const response = await fetch('/api/documents', { method: 'POST', body: formData })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Upload failed. Please try again.')
      setDocuments(current => [...data.documents, ...current])
      setSelectedFiles([])
      setUploadSuccess(`${data.documents.length} ${data.documents.length === 1 ? 'file' : 'files'} uploaded and SHA-256 ${data.documents.length === 1 ? 'hash' : 'hashes'} generated.`)
    } catch (error) {
      setUploadError(error.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><ShieldCheck size={23} /></div>
          <div><strong>docverify</strong><span>DOCUMENT SECURITY</span></div>
          <button className="mobile-close" onClick={() => setMenuOpen(false)}><X size={19}/></button>
        </div>
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          {navItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${active === label ? 'active' : ''}`}
              onClick={() => { setActive(label); setMenuOpen(false) }}>
              <Icon size={18}/><span>{label}</span>
              {label === 'Verification History' && <span className="nav-count">8</span>}
            </button>
          ))}
        </nav>
        <div className="workspace-label admin-label">ADMINISTRATION</div>
        <nav>
          {adminItems.map(({ label, icon: Icon }) => (
            <button key={label} className={`nav-item ${active === label ? 'active' : ''}`}
              onClick={() => { setActive(label); setMenuOpen(false) }}>
              <Icon size={18}/><span>{label}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="chain-status"><span className={`pulse-dot ${networkConnected ? '' : 'offline'}`}></span><div><b>{networkLabel}</b><small>DocVerify API</small></div></div>
          <div className="profile">
            <div className="avatar">SK</div>
            <div className="profile-info"><b>Santhosh Kumar</b><small>Administrator</small></div>
            <ChevronDown size={16} className="muted"/>
          </div>
        </div>
      </aside>

      {menuOpen && <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation"/>}
      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setMenuOpen(true)}><Menu size={21}/></button>
          <div className="breadcrumbs">Workspace <span>/</span> <b>{title}</b></div>
          <div className="top-actions">
            <label className="search-box"><Search size={17}/><input placeholder="Search documents..." value={query} onChange={e => setQuery(e.target.value)}/><kbd>⌘ K</kbd></label>
            <button className="icon-button notification"><Bell size={19}/><i></i></button>
            <div className="top-avatar">SK</div>
          </div>
        </header>

        <div className="page-content">
          <div className="welcome-row">
            <div><div className="eyebrow">DOCUMENT WORKSPACE</div><h1>{title}</h1><p className="subtitle">{active === 'Upload Document' ? 'Add documents and create their SHA-256 fingerprints.' : 'Here’s what’s happening with your documents today.'}</p></div>
            {active !== 'Upload Document' && <button className="primary-button" onClick={() => setActive('Upload Document')}><Plus size={17}/> Upload document</button>}
          </div>

          {active === 'Upload Document' ? (
            <UploadPanel
              files={selectedFiles}
              dragging={dragging}
              uploading={uploading}
              error={uploadError}
              success={uploadSuccess}
              onFilesAdded={addFiles}
              onDragging={setDragging}
              onRemoveFile={index => setSelectedFiles(current => current.filter((_, fileIndex) => fileIndex !== index))}
              onUpload={uploadFiles}
            />
          ) : <>
          {documentsError && <div className="notice error-notice" role="alert">Couldn’t load your documents: {documentsError}</div>}
          <section className="stats-grid">
            <Stat title="Total documents" value={documents.length} note="Uploaded to this workspace" icon={Files} tone="violet" />
            <Stat title="Fingerprints generated" value={documents.filter(doc => doc.hash).length} note="SHA-256 hashes created" icon={CheckCircle2} tone="green" />
            <Stat title="Needs attention" value="—" note="Verification not configured" icon={AlertTriangle} tone="orange" />
            <Stat title="Blockchain records" value="0" note="Contract not deployed" icon={Blocks} tone="blue" />
          </section>

          <section className="content-grid">
            <div className="panel documents-panel">
              <div className="panel-heading"><div><h2>Recent documents</h2><p>Latest files added to your workspace</p></div><button className="text-button" onClick={() => setActive('My Documents')}>View all <ArrowUpRight size={15}/></button></div>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>DOCUMENT</th><th>STATUS</th><th>SHA-256 HASH</th><th>UPLOADED</th><th></th></tr></thead>
                  <tbody>{filtered.map((doc) => {
                    const { Icon, color } = getFileStyle(doc.name)
                    return <tr key={doc.id}>
                      <td><div className="file-cell"><div className={`file-icon ${color}`}><Icon size={18}/></div><div><b>{doc.name}</b><small>{formatBytes(doc.size)}</small></div></div></td>
                      <td><Status status="Uploaded"/></td><td><code title={doc.hash}>{doc.hash.slice(0, 8)}…{doc.hash.slice(-8)}</code></td><td className="date-cell">{new Date(doc.uploadedAt).toLocaleString()}</td>
                      <td><span className="more-button" title="Stored securely on this server"><MoreHorizontal size={19}/></span></td>
                    </tr>
                  })}</tbody>
                </table>
                {documentsLoading && <div className="empty-state">Loading your documents…</div>}
                {!documentsLoading && filtered.length === 0 && <div className="empty-state">{query ? `No documents match “${query}”.` : 'No documents uploaded yet. Use “Upload document” to add your first file.'}</div>}
              </div>
              <div className="table-footer"><span>{filtered.length} uploaded {filtered.length === 1 ? 'document' : 'documents'}</span><button onClick={() => setActive('Upload Document')}>Upload document <ArrowUpRight size={14}/></button></div>
            </div>

            <div className="right-column">
              <div className="panel quick-panel">
                <div className="panel-heading"><div><h2>Quick actions</h2><p>Common document tasks</p></div></div>
                <button className="quick-action" onClick={() => setActive('Upload Document')}><div className="quick-icon upload-tone"><Upload size={18}/></div><div><b>Upload a document</b><small>Add a new file and generate its hash</small></div><ArrowUpRight size={16}/></button>
                <button className="quick-action" onClick={() => setActive('Verify Document')}><div className="quick-icon verify-tone"><ScanSearch size={18}/></div><div><b>Verify integrity</b><small>Check if a document was modified</small></div><ArrowUpRight size={16}/></button>
                <button className="quick-action" onClick={() => setActive('Verification History')}><div className="quick-icon history-tone"><History size={18}/></div><div><b>View verification history</b><small>Review previous verification checks</small></div><ArrowUpRight size={16}/></button>
              </div>
              <div className="network-card">
                <div className="network-top"><div className="network-icon"><Blocks size={19}/></div><span className={`live-label ${networkConnected ? '' : 'offline'}`}><i/> {networkConnected ? 'LIVE NETWORK' : 'API OFFLINE'}</span></div>
                <h3>Blockchain status</h3><p>Your document fingerprints are protected by a decentralized ledger.</p>
                <div className="network-detail"><span>Network</span><b>Ethereum Sepolia</b></div>
                <div className="network-detail"><span>Connection</span><b className={networkConnected ? 'connected' : 'disconnected'}>{networkDetail}</b></div>
                <div className="network-detail api-output"><span>Backend output</span><b>{apiOutput}</b></div>
                <div className="network-detail"><span>Contract</span><b className="contract-address">Not deployed yet</b></div>
                <div className="network-progress"><span/></div>
                <small className="network-footnote">Test network · No real funds required</small>
              </div>
            </div>
          </section>
          </>}
          <footer>© 2026 DocVerify. Secure documents. Trusted verification. <span>Privacy-first by design</span></footer>
        </div>
      </main>
    </div>
  )
}

function UploadPanel({ files, dragging, uploading, error, success, onFilesAdded, onDragging, onRemoveFile, onUpload }) {
  return <section className="upload-layout">
    <div className="panel upload-panel">
      <div className="panel-heading"><div><h2>Upload documents</h2><p>Your files stay on this server. A SHA-256 fingerprint is generated for each upload.</p></div></div>
      <label
        className={`upload-dropzone ${dragging ? 'dragging' : ''}`}
        htmlFor="document-files"
        onDragOver={event => { event.preventDefault(); onDragging(true) }}
        onDragLeave={() => onDragging(false)}
        onDrop={event => { event.preventDefault(); onDragging(false); onFilesAdded(event.dataTransfer.files) }}
      >
        <input id="document-files" type="file" multiple accept=".csv,.doc,.docx,.jpeg,.jpg,.pdf,.png,.ppt,.pptx,.rtf,.txt,.xls,.xlsx" onChange={event => { onFilesAdded(event.target.files); event.target.value = '' }} />
        <span className="drop-icon"><Upload size={23}/></span>
        <strong>Drop your files here, or <span>browse</span></strong>
        <small>PDF, Word, Excel, PowerPoint, text, CSV, or image · Up to 20 MB each · 5 files at a time</small>
      </label>
      {error && <div className="notice error-notice" role="alert">{error}</div>}
      {success && <div className="notice success-notice" role="status"><CheckCircle2 size={17}/>{success}</div>}
      {files.length > 0 && <div className="selected-files">
        <div className="selected-heading"><b>Selected files</b><span>{files.length} / 5</span></div>
        {files.map((file, index) => {
          const { Icon, color } = getFileStyle(file.name)
          return <div className="selected-file" key={`${file.name}-${file.lastModified}-${index}`}>
            <div className={`file-icon ${color}`}><Icon size={17}/></div>
            <div className="selected-file-info"><b>{file.name}</b><small>{formatBytes(file.size)}</small></div>
            <button type="button" className="remove-file" aria-label={`Remove ${file.name}`} onClick={() => onRemoveFile(index)}><Trash2 size={16}/></button>
          </div>
        })}
      </div>}
      <div className="upload-actions">
        <span>Files are hashed before being listed as uploaded.</span>
        <button type="button" className="primary-button" disabled={!files.length || uploading} onClick={onUpload}>
          {uploading ? <><LoaderCircle className="spin" size={16}/> Uploading…</> : <><Upload size={16}/> Upload {files.length || ''} {files.length === 1 ? 'file' : 'files'}</>}
        </button>
      </div>
    </div>
    <aside className="upload-help">
      <div className="quick-icon verify-tone"><ShieldCheck size={18}/></div>
      <h3>What happens to my file?</h3>
      <p>The backend stores the file and calculates a SHA-256 fingerprint. The fingerprint helps detect byte-for-byte changes; it does not verify the document’s claims or identity.</p>
      <p>Only upload files you’re authorized to store. Uploaded files are kept in this project’s local <code>backend/uploads</code> folder.</p>
    </aside>
  </section>
}

function getFileStyle(name) {
  const extension = name.split('.').pop().toLowerCase()
  if (['png', 'jpg', 'jpeg'].includes(extension)) return { Icon: FileImage, color: 'purple' }
  if (['xls', 'xlsx', 'csv'].includes(extension)) return { Icon: FileSpreadsheet, color: 'green' }
  return { Icon: FileText, color: 'blue' }
}
function formatBytes(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
function Stat({ title, value, note, icon: Icon, tone }) {
  return <div className="stat-card"><div className="stat-top"><span>{title}</span><div className={`stat-icon ${tone}`}><Icon size={18}/></div></div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>
}
function Status({ status }) {
  const cls = status === 'Uploaded' ? 'uploaded' : status === 'Verified' ? 'success' : status === 'Modified' ? 'danger' : 'pending'
  const Icon = status === 'Verified' || status === 'Uploaded' ? CheckCircle2 : status === 'Modified' ? AlertTriangle : Clock3
  return <span className={`status ${cls}`}><Icon size={13}/>{status}</span>
}
export default App
