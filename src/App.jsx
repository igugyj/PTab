import { useState, useEffect, useCallback, useMemo } from 'react'
import VideoBackground from './components/VideoBackground'
import Clock from './components/Clock'
import SettingsPanel from './components/SettingsPanel'
import { listVideos, loadVideoById, addVideo, removeVideo } from './utils/db'
import './App.css'

const DEFAULT_SETTINGS = {
  showClock: true,
  clockPos: 'mc', // 九宫格位置：tl/tc/tr/ml/mc/mr/bl/bc/br
  overlayOpacity: 0.35,
  accentColor: '#f0c040',
  videoMode: 'random', // 每次打开新标签页的选片方式：random / sequential
}

const LAST_VIDEO_KEY = 'newtab_last_video_id'

function readLastVideoId() {
  try {
    const raw = localStorage.getItem(LAST_VIDEO_KEY)
    return raw === null ? null : Number(raw)
  } catch {
    return null
  }
}

function writeLastVideoId(id) {
  try {
    localStorage.setItem(LAST_VIDEO_KEY, String(id))
  } catch {
    // ignore
  }
}

// 从列表里挑下一条：
// sequence 模式按添加顺序取上一条的下一条（末尾回绕）；
// random 模式在多于一条时排除上一条，避免连续两次相同。
function pickVideo(list, mode) {
  if (!list.length) return null
  const lastId = readLastVideoId()
  if (mode === 'sequential') {
    const index = list.findIndex((video) => video.id === lastId)
    const next = index === -1 ? 0 : (index + 1) % list.length
    return list[next]
  }
  if (list.length === 1) return list[0]
  const candidates = list.filter((video) => video.id !== lastId)
  const pool = candidates.length ? candidates : list
  return pool[Math.floor(Math.random() * pool.length)]
}

export default function App() {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem('newtab_settings')
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) }
    } catch {
      // ignore
    }
    return DEFAULT_SETTINGS
  })

  const [videos, setVideos] = useState([])
  const [activeVideo, setActiveVideo] = useState(null)
  const [showSettings, setShowSettings] = useState(false)

  useEffect(() => {
    localStorage.setItem('newtab_settings', JSON.stringify(settings))
  }, [settings])

  // 挂载时读列表并选片；播放模式改动只在下次打开新标签页时生效
  useEffect(() => {
    let cancelled = false

    ;(async () => {
      const list = await listVideos()
      if (cancelled) return
      setVideos(list)

      const chosen = pickVideo(list, settings.videoMode)
      if (!chosen) return

      const video = await loadVideoById(chosen.id)
      if (cancelled || !video) return
      writeLastVideoId(video.id)
      setActiveVideo(video)
    })()

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 记忆化对象 URL：只在视频本体变化时重建，避免每次渲染都换 src 导致视频重载卡顿
  const videoUrl = useMemo(
    () => (activeVideo ? URL.createObjectURL(activeVideo.blob) : null),
    [activeVideo],
  )

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl)
    }
  }, [videoUrl])

  const refreshVideos = useCallback(async () => {
    const list = await listVideos()
    setVideos(list)
    return list
  }, [])

  const playVideo = useCallback(async (id) => {
    const video = await loadVideoById(id)
    if (!video) return
    writeLastVideoId(video.id)
    setActiveVideo(video)
  }, [])

  // 点击列表里的视频名：立即切换播放（同时更新“上次播放”，供下次打开计算）
  const handleSelectVideo = useCallback(
    async (id) => {
      if (activeVideo?.id === id) return
      await playVideo(id)
    },
    [activeVideo, playVideo],
  )

  const handleAddVideos = useCallback(
    async (files) => {
      const list = Array.from(files || [])
      for (const file of list) {
        await addVideo(file)
      }
      const nextList = await refreshVideos()
      // 添加视频不打断当前播放；只有原本没有视频时才立即挑一条
      if (activeVideo || !nextList.length) return
      const chosen = pickVideo(nextList, settings.videoMode)
      if (chosen) await playVideo(chosen.id)
    },
    [activeVideo, refreshVideos, playVideo, settings.videoMode],
  )

  const handleRemoveVideo = useCallback(
    async (id) => {
      const removedIndex = videos.findIndex((video) => video.id === id)
      await removeVideo(id)
      const nextList = await refreshVideos()
      if (activeVideo?.id !== id) return

      if (!nextList.length) {
        setActiveVideo(null)
        return
      }

      // 删掉正在播放的视频：顺序模式接替它原位置的下一条，随机模式重新随机
      let chosen
      if (settings.videoMode === 'sequential') {
        const index = Math.min(Math.max(removedIndex, 0), nextList.length - 1)
        chosen = nextList[index]
      } else {
        chosen = pickVideo(nextList, settings.videoMode)
      }
      if (chosen) await playVideo(chosen.id)
    },
    [activeVideo, videos, refreshVideos, playVideo, settings.videoMode],
  )

  const handleChange = (newSettings) => {
    setSettings(newSettings)
  }

  return (
    <div
      className={`app${videoUrl ? '' : ' no-video'}`}
      style={{ '--accent': settings.accentColor }}
    >
      <VideoBackground
        src={videoUrl}
        overlayOpacity={settings.overlayOpacity}
      />

      <div className={`content pos-${settings.clockPos}`}>
        {settings.showClock && <Clock />}
      </div>

      <button
        className="settings-btn"
        onClick={() => setShowSettings(true)}
        title="Settings"
      >
        ⚙
      </button>

      {showSettings && (
        <SettingsPanel
          settings={settings}
          videos={videos}
          activeVideoId={activeVideo?.id ?? null}
          onChange={handleChange}
          onAddVideos={handleAddVideos}
          onSelectVideo={handleSelectVideo}
          onRemoveVideo={handleRemoveVideo}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  )
}
