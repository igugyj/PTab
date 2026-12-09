import { useState, useRef } from 'react'

const PRESET_COLORS = ['#f0c040', '#60d0f0', '#f08060', '#80e0a0', '#e080d0', '#ffffff']

// 时钟位置九宫格（3x3），顺序即渲染顺序
const CLOCK_POSITIONS = ['tl', 'tc', 'tr', 'ml', 'mc', 'mr', 'bl', 'bc', 'br']
const POSITION_LABELS = {
  tl: 'Top left',
  tc: 'Top center',
  tr: 'Top right',
  ml: 'Middle left',
  mc: 'Center',
  mr: 'Middle right',
  bl: 'Bottom left',
  bc: 'Bottom center',
  br: 'Bottom right',
}

const VIDEO_MODES = [
  { value: 'random', label: 'Random' },
  { value: 'sequential', label: 'Sequential' },
]

export default function SettingsPanel({
  settings,
  videos,
  activeVideoId,
  onChange,
  onAddVideos,
  onSelectVideo,
  onRemoveVideo,
  onClose,
}) {
  const [local, setLocal] = useState({ ...settings })
  const [uploading, setUploading] = useState(false)
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef(null)
  const dragCounter = useRef(0) // 记录拖拽进入层级，避免子元素触发 dragleave 误判

  const update = (key, value) =>
    setLocal((prev) => ({ ...prev, [key]: value }))

  const isFileDrag = (e) =>
    Array.from(e.dataTransfer?.types || []).includes('Files')

  // 点击选择与拖拽共用：一次加入所有视频文件
  const handleFiles = async (fileList) => {
    if (uploading) return
    const videoFiles = Array.from(fileList || []).filter((file) =>
      file.type.startsWith('video/'),
    )
    if (!videoFiles.length) return
    setUploading(true)
    try {
      await onAddVideos(videoFiles)
    } finally {
      setUploading(false)
    }
  }

  const handleFile = async (e) => {
    const { files } = e.target
    e.target.value = '' // 允许再次选择同一个文件
    await handleFiles(files)
  }

  const handleRemove = async (id) => {
    await onRemoveVideo(id)
  }

  const handleSave = () => {
    onChange(local)
    onClose()
  }

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) onClose()
  }

  // 拖拽事件挂在全屏遮罩上：整页都是判定区域，配合计数器抵消子元素的 enter/leave
  const handleDragEnter = (e) => {
    e.preventDefault()
    if (!isFileDrag(e)) return
    dragCounter.current += 1
    setDragging(true)
  }

  const handleDragLeave = (e) => {
    e.preventDefault()
    if (dragCounter.current === 0) return
    dragCounter.current -= 1
    if (dragCounter.current === 0) setDragging(false)
  }

  const handleDragOver = (e) => {
    if (isFileDrag(e)) e.preventDefault()
  }

  const handleDrop = async (e) => {
    e.preventDefault()
    dragCounter.current = 0
    setDragging(false)
    await handleFiles(e.dataTransfer.files)
  }

  return (
    <div
      className="settings-backdrop"
      onClick={handleBackdropClick}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div className="settings-panel">
        <div className="settings-header">
          <h2>Settings</h2>
          <button className="settings-close" onClick={onClose}>✕</button>
        </div>

        <div className="settings-body">
          <section className="settings-section">
            <label className="settings-label">
              Background Videos{videos.length > 0 ? ` — ${videos.length}` : ''}
            </label>

            <div
              className={`upload-zone compact${dragging ? ' drag-over' : ''}`}
              onClick={() => fileRef.current?.click()}
            >
              {uploading ? (
                <span>Adding…</span>
              ) : (
                <>
                  <span className="upload-icon">📁</span>
                  <span>{dragging ? 'Drop it!' : 'Click or drag videos here'}</span>
                  <span className="upload-hint">Add one or more .mp4, .webm, or .ogg files</span>
                </>
              )}
            </div>

            {videos.length > 0 && (
              <ul className="video-list">
                {videos.map((video) => {
                  const playing = video.id === activeVideoId
                  return (
                    <li
                      key={video.id}
                      className={`video-item${playing ? ' active' : ''}`}
                    >
                      <button
                        type="button"
                        className="video-name"
                        title={playing ? video.name : `Play ${video.name}`}
                        onClick={() => onSelectVideo(video.id)}
                      >
                        {video.name}
                      </button>
                      {playing && (
                        <span className="video-playing">Playing</span>
                      )}
                      <button
                        type="button"
                        className="video-remove"
                        onClick={() => handleRemove(video.id)}
                        title="Remove from list"
                        aria-label={`Remove ${video.name}`}
                      >
                        ✕
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}

            <input
              ref={fileRef}
              type="file"
              accept="video/mp4,video/webm,video/ogg"
              multiple
              style={{ display: 'none' }}
              onChange={handleFile}
            />
          </section>

          <section className="settings-section">
            <label className="settings-label">Playback</label>
            <div
              className="mode-options"
              role="group"
              aria-label="Video playback order"
            >
              {VIDEO_MODES.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  className={`mode-option${local.videoMode === mode.value ? ' active' : ''}`}
                  onClick={() => update('videoMode', mode.value)}
                  aria-pressed={local.videoMode === mode.value}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            <p className="settings-hint">
              A video is picked each time you open a new tab.
            </p>
          </section>

          <section className="settings-section">
            <label className="settings-label">Display</label>
            <div className="settings-toggle-row">
              <span className="settings-toggle-text">Clock and date</span>
              <button
                type="button"
                role="switch"
                aria-checked={local.showClock}
                className={`settings-toggle${local.showClock ? ' on' : ''}`}
                onClick={() => update('showClock', !local.showClock)}
              >
                <span className="settings-toggle-knob" />
              </button>
            </div>
          </section>

          <section className="settings-section">
            <label className="settings-label">Clock Position</label>
            <div className="pos-grid">
              {CLOCK_POSITIONS.map((pos) => (
                <button
                  key={pos}
                  type="button"
                  className={`pos-cell pos-${pos}${local.clockPos === pos ? ' active' : ''}`}
                  onClick={() => update('clockPos', pos)}
                  title={POSITION_LABELS[pos]}
                  aria-label={POSITION_LABELS[pos]}
                  aria-pressed={local.clockPos === pos}
                />
              ))}
            </div>
          </section>

          <section className="settings-section">
            <label className="settings-label">
              Overlay Opacity — <strong>{Math.round(local.overlayOpacity * 100)}%</strong>
            </label>
            <input
              type="range"
              className="settings-slider"
              min="0"
              max="0.85"
              step="0.05"
              value={local.overlayOpacity}
              onChange={(e) => update('overlayOpacity', parseFloat(e.target.value))}
            />
            <div className="settings-slider-labels">
              <span>Clear</span>
              <span>Dark</span>
            </div>
          </section>

          <section className="settings-section">
            <label className="settings-label">Accent Color</label>
            <div className="color-presets">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  className={`color-dot ${local.accentColor === c ? 'active' : ''}`}
                  style={{ background: c }}
                  onClick={() => update('accentColor', c)}
                />
              ))}
              <input
                type="color"
                className="color-picker"
                value={local.accentColor}
                onChange={(e) => update('accentColor', e.target.value)}
                title="Custom color"
              />
            </div>
          </section>
        </div>

        <div className="settings-footer">
          <button className="btn-cancel" onClick={onClose}>Cancel</button>
          <button className="btn-save" onClick={handleSave}>Save</button>
        </div>
      </div>
    </div>
  )
}
