const DB_NAME = 'ptab-videos'
const DB_VERSION = 2
const LEGACY_STORE = 'videos' // v1：单个固定键 uploaded_video
const STORE_NAME = 'playlist' // v2：keyPath id + autoIncrement
const LEGACY_KEY = 'uploaded_video'

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = (event) => {
      const db = request.result
      const tx = request.transaction

      // v1 的键值库保留为空壳，避免升级过程中的边界问题
      if (!db.objectStoreNames.contains(LEGACY_STORE)) {
        db.createObjectStore(LEGACY_STORE)
      }
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true })
      }

      // 把 v1 的单视频迁移进播放列表：Blob 直接存，兼容旧的 { data: ArrayBuffer }
      if (event.oldVersion < 2) {
        const legacyStore = tx.objectStore(LEGACY_STORE)
        const getRequest = legacyStore.get(LEGACY_KEY)
        getRequest.onsuccess = () => {
          const result = getRequest.result
          if (!result) return
          const blob = result.blob || new Blob([result.data], { type: result.type })
          tx.objectStore(STORE_NAME).add({
            name: result.name || 'Untitled video',
            type: result.type || blob.type,
            blob,
            addedAt: Date.now(),
          })
          legacyStore.delete(LEGACY_KEY)
        }
      }
    }

    request.onblocked = () => {
      reject(new Error('IndexedDB upgrade blocked. Close other PTab tabs and reload.'))
    }
    request.onsuccess = () => {
      const db = request.result
      // 其他标签页升级数据库时自动让路，避免版本变更被旧连接卡住
      db.onversionchange = () => db.close()
      resolve(db)
    }
    request.onerror = () => reject(request.error)
  })
}

/**
 * 在播放列表库上跑一个事务，结束后关闭连接。
 * setup(store) 里同步发起请求，请求结果写进闭包变量，事务完成后再返回。
 */
async function runTransaction(mode, setup) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode)
    const outcome = { value: null }
    setup(tx.objectStore(STORE_NAME), outcome)
    tx.oncomplete = () => {
      db.close()
      resolve(outcome.value)
    }
    tx.onerror = () => {
      db.close()
      reject(tx.error)
    }
    tx.onabort = () => {
      db.close()
      reject(tx.error)
    }
  })
}

export async function listVideos() {
  // 只返回元数据，不把 blob 带到 UI 层；autoIncrement 主键天然就是添加顺序
  return runTransaction('readonly', (store, outcome) => {
    const request = store.getAll()
    request.onsuccess = () => {
      outcome.value = request.result.map(({ id, name, addedAt }) => ({ id, name, addedAt }))
    }
  })
}

export async function loadVideoById(id) {
  return runTransaction('readonly', (store, outcome) => {
    const request = store.get(id)
    request.onsuccess = () => {
      const result = request.result
      if (!result) return
      // 新格式直接拿 Blob 句柄（不复制进内存）；兼容旧版本存的 { data: ArrayBuffer }
      const blob = result.blob || new Blob([result.data], { type: result.type })
      outcome.value = { id: result.id, name: result.name, blob }
    }
  })
}

export async function addVideo(file) {
  return runTransaction('readwrite', (store, outcome) => {
    const request = store.add({
      // 直接存 File/Blob：IndexedDB 原生支持，避免先 arrayBuffer() 把大文件
      // 整个读进主线程内存（大视频上传/保存时会明显卡顿）
      name: file.name || 'Untitled video',
      type: file.type,
      blob: file,
      addedAt: Date.now(),
    })
    request.onsuccess = () => {
      outcome.value = request.result
    }
  })
}

export async function removeVideo(id) {
  return runTransaction('readwrite', (store) => {
    store.delete(id)
  })
}
