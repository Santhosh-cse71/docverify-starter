import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import morgan from 'morgan'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import multer from 'multer'
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream } from 'node:fs'
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

dotenv.config()
const app = express()
const dataDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), 'uploads')
const metadataDirectory = path.join(dataDirectory, 'metadata')
await mkdir(metadataDirectory, { recursive: true })

app.use(helmet())
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }))
app.use(express.json({ limit: '1mb' }))
app.use(morgan('dev'))

const allowedExtensions = new Set([
  '.csv', '.doc', '.docx', '.jpeg', '.jpg', '.pdf', '.png', '.ppt', '.pptx',
  '.rtf', '.txt', '.xls', '.xlsx',
])
const upload = multer({
  storage: multer.diskStorage({
    destination: dataDirectory,
    filename: (_req, file, callback) => {
      callback(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`)
    },
  }),
  limits: { fileSize: 20 * 1024 * 1024, files: 5 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase()
    if (!allowedExtensions.has(extension)) {
      callback(new Error('Choose a PDF, Office document, text, CSV, or image file.'))
      return
    }
    callback(null, true)
  },
})

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'DocVerify API', timestamp: new Date().toISOString() })
})

app.get('/api/documents', async (_req, res, next) => {
  try {
    const entries = await readdir(metadataDirectory)
    const documents = await Promise.all(
      entries.filter(name => name.endsWith('.json')).map(async name => {
        const content = await readFile(path.join(metadataDirectory, name), 'utf8')
        return JSON.parse(content)
      }),
    )
    documents.sort((first, second) => second.uploadedAt.localeCompare(first.uploadedAt))
    res.json({ documents })
  } catch (error) {
    next(error)
  }
})

app.post('/api/documents', upload.array('files', 5), async (req, res, next) => {
  try {
    if (!req.files?.length) {
      res.status(400).json({ error: 'Choose at least one file to upload.' })
      return
    }

    const documents = await Promise.all(req.files.map(async file => {
      const hash = createHash('sha256')
      for await (const chunk of createReadStream(file.path)) hash.update(chunk)
      const document = {
        id: path.basename(file.filename, path.extname(file.filename)),
        name: path.basename(file.originalname).replace(/[\u0000-\u001f\u007f]/g, ''),
        size: file.size,
        contentType: file.mimetype,
        hash: hash.digest('hex'),
        uploadedAt: new Date().toISOString(),
      }
      await writeFile(path.join(metadataDirectory, `${document.id}.json`), JSON.stringify(document))
      return document
    }))

    res.status(201).json({ documents })
  } catch (error) {
    next(error)
  }
})

app.use((error, _req, res, _next) => {
  if (error instanceof multer.MulterError) {
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
    res.status(status).json({
      error: error.code === 'LIMIT_FILE_SIZE'
        ? 'Each file must be 20 MB or smaller.'
        : 'You can upload up to 5 files at a time.',
    })
    return
  }
  if (error.message === 'Choose a PDF, Office document, text, CSV, or image file.') {
    res.status(400).json({ error: error.message })
    return
  }
  console.error('API error:', error)
  res.status(500).json({ error: 'Upload failed due to a server error.' })
})

const PORT = process.env.PORT || 5000
if (process.env.MONGODB_URI) {
  mongoose.connect(process.env.MONGODB_URI)
    .then(() => console.log('MongoDB connected'))
    .catch(err => console.error('MongoDB connection error:', err.message))
}
app.listen(PORT, () => console.log(`DocVerify API running on http://localhost:${PORT}`))
