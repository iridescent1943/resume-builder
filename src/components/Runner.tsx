import { useEffect, useRef, useState } from 'react'

/**
 * 顶栏里的像素小动画（纯装饰）：
 * 绿色小家伙从 Cover Letter 标签的字母 C 正上方出发往右跑，蘑菇慢慢往左走，
 * 碰到蘑菇前小家伙会算好时机跳起来正好踩上去，蘑菇压扁，冒出一个 “+1”。
 * 只跑一趟：踩完蘑菇后停下，前方冒出像素对话气泡 “You will get there, keep it up ♥”（爱心是像素画的），
 * 对白像老式像素游戏：浅色圆角块，文字一个字一个字打出来，爱心最后出现并轻轻跳动。
 * 说完气泡先收起，小家伙闪几下再消失，不再循环。
 * 鼠标放上去暂停；系统开启“减少动态效果”时只显示小家伙站着说这句话的静止画面。
 */

const PX = 2 // 一个像素格 = 2 个屏幕像素
const RUNNER_W = 10 * PX
const SHROOM_W = 8 * PX
const SPEED = 55 // 小家伙每秒跑多少像素
const SHROOM_SPEED = 12 // 蘑菇每秒走多少像素（往左）
const JUMP_TIME = 0.55 // 一次跳跃多少秒
const JUMP_HEIGHT = 22 // 跳多高（像素）
const SQUASH_TIME = 0.45 // 压扁后停留多久消失
const POP_TIME = 0.8 // “+1” 飘多久
const BUBBLE_GAP = 14 + 20 + 90 // 气泡和小家伙的间距 + 气泡内边距 + 右侧渐隐区
const TALK_TIME = 5 // 气泡显示多少秒
const TALK_DELAY = 2 // 踩完最后一个蘑菇后，再跑多久停下来说话（秒）
const TYPE_TIME = 0.045 // 打字效果：每个字出现的间隔（秒）
const CLOSE_TIME = 0.3 // 气泡收起动画多久
const LEAVE_TIME = 0.9 // 说完后小家伙淡出消失多久
export const MESSAGE = 'You will get there, keep it up'

interface Shroom {
  id: number
  x: number
  squashedAt: number | null
}
interface Pop {
  id: number
  x: number
}
interface Scene {
  time: number
  runnerX: number
  stopX: number // 在哪里停下来说话
  jumpT: number | null // 跳跃进行了多久；null 表示在地上
  shrooms: Shroom[]
  pops: (Pop & { at: number })[]
  talkAt: number | null // 开始说话的时间；null 表示还没说
  lastStompAt: number | null // 最近一次踩扁蘑菇的时间
  done: boolean // 已经跑出右边
}

let nextId = 1

/** 在轨道右侧随机摆几个蘑菇，互相隔开一段距离 */
function spawnShrooms(startX: number, stopX: number): Shroom[] {
  // 蘑菇摆在出发点之后、停靠点之前；最后一个要留出踩完后再跑 TALK_DELAY 秒的距离
  const start = startX + 90
  const end = stopX - SPEED * TALK_DELAY
  const span = Math.max(0, end - start)
  // 至少 3 个，地方够宽就多摆一个；相邻蘑菇至少隔 60px，才来得及一个一个踩
  const count = span > 640 ? 4 : 3
  const spacing = Math.max(60, span / count)
  return Array.from({ length: count }, (_, i) => ({
    id: nextId++,
    x: start + spacing * (i + 0.5 + (Math.random() - 0.5) * 0.3),
    squashedAt: null,
  }))
}

const talkElapsed = (s: Scene) => (s.talkAt === null ? -1 : s.time - s.talkAt)
const isTalking = (s: Scene) => s.talkAt !== null && talkElapsed(s) < TALK_TIME
const isLeaving = (s: Scene) => s.talkAt !== null && talkElapsed(s) >= TALK_TIME

function step(s: Scene, dt: number, width: number) {
  s.time += dt
  // 踩完蘑菇、跑到停靠点：停下来说话
  // 前面已经没有没踩的蘑菇（万一漏踩、蘑菇走到身后了，也不会卡住）
  const cleared = s.shrooms.every((m) => m.squashedAt !== null || m.x + SHROOM_W < s.runnerX)
  // 前面没有蘑菇了，踩完最后一个后再跑 TALK_DELAY 秒停下（窗口太窄时，最晚在停靠点停下）
  const waited = s.lastStompAt !== null && s.time - s.lastStompAt >= TALK_DELAY
  if (s.talkAt === null && cleared && s.jumpT === null && (waited || s.runnerX >= s.stopX)) s.talkAt = s.time
  if (s.talkAt === null) s.runnerX += SPEED * dt // 停下说话后就不再往前跑
  for (const m of s.shrooms) if (m.squashedAt === null) m.x -= SHROOM_SPEED * dt

  if (s.jumpT !== null) {
    s.jumpT += dt
    if (s.jumpT >= JUMP_TIME) {
      s.jumpT = null
      // 落地：脚下有蘑菇就踩扁它
      const center = s.runnerX + RUNNER_W / 2
      const hit = s.shrooms.find((m) => m.squashedAt === null && Math.abs(m.x + SHROOM_W / 2 - center) < 14)
      if (hit) {
        hit.squashedAt = s.time
        s.lastStompAt = s.time
        s.pops.push({ id: nextId++, x: hit.x, at: s.time })
      }
    }
  } else {
    // 前面最近的蘑菇：算好距离，起跳后正好落在它头上
    const ahead = s.shrooms
      .filter((m) => m.squashedAt === null && m.x > s.runnerX)
      .sort((a, b) => a.x - b.x)[0]
    const gap = ahead ? ahead.x + (SHROOM_W - RUNNER_W) / 2 - s.runnerX : Infinity
    if (gap <= (SPEED + SHROOM_SPEED) * JUMP_TIME) s.jumpT = 0
  }

  s.shrooms = s.shrooms.filter(
    (m) => m.x > -SHROOM_W && (m.squashedAt === null || s.time - m.squashedAt < SQUASH_TIME),
  )
  s.pops = s.pops.filter((p) => s.time - p.at < POP_TIME)

  // 说完话、闪烁消失后：这一趟结束
  if (talkElapsed(s) >= TALK_TIME + LEAVE_TIME) s.done = true
  if (s.runnerX > width + 10) s.done = true // 保险：万一没停下来，跑出右边也算结束
}

const BUBBLE_FONT = '500 16px "Pixelify Sans"'
const HEART_SPACE = 8 + 14 // 文字和爱心的间距 + 爱心宽度

/** 气泡内容（文字 + 爱心）的宽度 */
function bubbleTextWidth() {
  const ctx = document.createElement('canvas').getContext('2d')
  if (!ctx) return 560
  ctx.font = `${BUBBLE_FONT}, monospace`
  return ctx.measureText(MESSAGE).width + HEART_SPACE
}

/** Cover Letter 标签里字母 C 的水平中心（屏幕坐标） */
function letterCenter() {
  const btn = document.querySelectorAll('.doc-tabs button')[1]
  const text = btn?.firstChild
  if (!text || text.nodeType !== Node.TEXT_NODE) return 0
  const range = document.createRange()
  range.setStart(text, 0)
  range.setEnd(text, 1)
  const r = range.getBoundingClientRect()
  return r.left + r.width / 2
}

function Bubble({ elapsed }: { elapsed: number }) {
  // 打字效果：已经打出来的字正常显示，还没打的先占位（隐藏），气泡宽度从一开始就固定
  const shown = Math.min(MESSAGE.length, Math.floor(elapsed / TYPE_TIME))
  const typed = shown >= MESSAGE.length
  const closing = elapsed > TALK_TIME - CLOSE_TIME
  return (
    <div className={`bubble${closing ? ' closing' : ''}`}>
      <span>
        {MESSAGE.slice(0, shown)}
        <span className="untyped">{MESSAGE.slice(shown)}</span>
      </span>
      {/* 像素爱心：和蘑菇同色，左上角一格高光；字打完才出现，然后轻轻跳动 */}
      <svg className={`bubble-heart${typed ? ' beating' : ''}`} viewBox="0 0 7 6" shapeRendering="crispEdges">
        <path d="M1 0h2v1h1V0h2v1h1v2H6v1H5v1H4v1H3V5H2V4H1V3H0V1h1z" />
        <rect className="shine" x="1" y="1" width="1" height="1" />
      </svg>
      {/* 气泡尾巴：阶梯状的小三角，从左下方指向小家伙 */}
      <svg className="bubble-tail" viewBox="0 0 3 3" shapeRendering="crispEdges">
        <path d="M3 0v3H0V2h1V1h1V0z" />
      </svg>
    </div>
  )
}

function RunnerSprite({ frame, jumping }: { frame: number | null; jumping: boolean }) {
  return (
    <svg className="runner-sprite" viewBox="0 0 10 10" shapeRendering="crispEdges">
      <rect className="body" x="2" y="0" width="6" height="1" />
      <rect className="body" x="1" y="1" width="8" height="6" />
      {/* 眼睛朝右看 */}
      <rect className="eye" x="4" y="2" width="2" height="2" />
      <rect className="eye" x="7" y="2" width="2" height="2" />
      <rect className="pupil" x="5" y="3" width="1" height="1" />
      <rect className="pupil" x="8" y="3" width="1" height="1" />
      {/* 脚：跑步时两帧交替，跳起时收起 */}
      {jumping ? (
        <>
          <rect className="body" x="2" y="7" width="2" height="1" />
          <rect className="body" x="6" y="7" width="2" height="1" />
        </>
      ) : (
        <>
          {/* frame 为 null：站着不动，两只脚都着地 */}
          <rect className="body" x="2" y="7" width="2" height={frame === 0 ? 2 : 3} />
          <rect className="body" x="6" y="7" width="2" height={frame === 1 ? 2 : 3} />
        </>
      )}
    </svg>
  )
}

function ShroomSprite({ frame, squashed }: { frame: number; squashed: boolean }) {
  if (squashed) {
    return (
      <svg className="shroom-sprite" viewBox="0 0 8 8" shapeRendering="crispEdges">
        <rect className="cap" x="0" y="5" width="8" height="2" />
        <rect className="spot" x="2" y="5" width="1" height="1" />
        <rect className="stem" x="2" y="7" width="4" height="1" />
      </svg>
    )
  }
  return (
    <svg className="shroom-sprite" viewBox="0 0 8 8" shapeRendering="crispEdges">
      <rect className="cap" x="1" y="0" width="6" height="1" />
      <rect className="cap" x="0" y="1" width="8" height="3" />
      <rect className="spot" x="2" y="1" width="1" height="1" />
      <rect className="spot" x="5" y="2" width="2" height="1" />
      <rect className="stem" x="2" y="4" width="4" height="3" />
      {/* 小脚两帧交替，像在慢慢走 */}
      <rect className="stem" x={frame ? 2 : 3} y="7" width="1" height="1" />
      <rect className="stem" x={frame ? 5 : 4} y="7" width="1" height="1" />
    </svg>
  )
}

export default function Runner() {
  const trackRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<Scene>({ time: 0, runnerX: 0, stopX: 0, jumpT: null, shrooms: [], pops: [], talkAt: null, lastStompAt: null, done: false })
  const pausedRef = useRef(false)
  const [view, setView] = useState<Scene | null>(null)

  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    const s = sceneRef.current
    let raf = 0
    let cancelled = false

    const setup = () => {
      // 出发点：Cover Letter 标签里字母 C 的正上方
      const trackLeft = track.getBoundingClientRect().left
      s.runnerX = Math.max(0, letterCenter() - trackLeft - RUNNER_W / 2)
      // 停靠点：前方留出整个气泡的宽度，气泡不会跑进右侧渐隐区
      s.stopX = Math.max(s.runnerX + 40, track.clientWidth - bubbleTextWidth() - BUBBLE_GAP)
      s.shrooms = spawnShrooms(s.runnerX, s.stopX)

      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        // 静止画面：小家伙站在停靠点说话
        setView({ ...s, shrooms: [], runnerX: s.stopX, talkAt: -2 }) // 字已全部打完
        return
      }
      last = performance.now()
      raf = requestAnimationFrame(loop)
    }

    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05) // 切回标签页时不要一下跳太远
      last = now
      if (!pausedRef.current) {
        step(s, dt, track.clientWidth)
        setView({ ...s, shrooms: s.shrooms.map((m) => ({ ...m })), pops: [...s.pops] })
        if (s.done) return // 跑完一趟就停，不再循环
      }
      raf = requestAnimationFrame(loop)
    }
    // 等字体都加载好再量（气泡宽度、字母 C 的位置都和字体有关），最多等 1.5 秒
    const fontsReady = document.fonts.load(BUBBLE_FONT).then(() => document.fonts.ready)
    Promise.race([fontsReady, new Promise((r) => setTimeout(r, 1500))]).then(() => {
      if (!cancelled) setup()
    })
    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
    }
  }, [])

  const t = view?.time ?? 0
  const jumpY =
    view?.jumpT != null ? 4 * JUMP_HEIGHT * (view.jumpT / JUMP_TIME) * (1 - view.jumpT / JUMP_TIME) : 0

  return (
    <div
      className="game-track"
      ref={trackRef}
      aria-hidden
      onMouseEnter={() => (pausedRef.current = true)}
      onMouseLeave={() => (pausedRef.current = false)}
    >
      {view && !view.done && (
        <>
          {view.shrooms.map((m) => (
            <div key={m.id} className="sprite" style={{ transform: `translateX(${m.x}px)` }}>
              <ShroomSprite frame={Math.floor(t * 3) % 2} squashed={m.squashedAt !== null} />
            </div>
          ))}
          {view.pops.map((p) => (
            <div key={p.id} className="pop" style={{ left: p.x }}>
              +1
            </div>
          ))}
          <div
            className={`sprite${isLeaving(view) ? ' leaving' : ''}`}
            style={{ transform: `translate(${view.runnerX}px, ${-jumpY}px)` }}
          >
            {isTalking(view) && <Bubble elapsed={talkElapsed(view)} />}
            <RunnerSprite
              frame={view.talkAt !== null ? null : Math.floor(t * 8) % 2}
              jumping={view.jumpT !== null}
            />
          </div>
        </>
      )}
    </div>
  )
}
