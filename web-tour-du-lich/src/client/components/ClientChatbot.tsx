import { useMemo, useState } from 'react'
import { PROMO_CAMPAIGNS, inferTourRegion } from '../../shared/data/mockData'
import {
  INITIAL_ATTRACTION_TICKETS,
  INITIAL_FLEET_VEHICLES,
  INITIAL_PARTNER_HOTELS,
} from '../../shared/data/cskhData'
import {
  ORDER_STATUS_META,
  TOUR_REGION_LABELS,
  type BookingOrder,
  type SupportThread,
  type Tour,
  type TourRegion,
  type UserProfile,
} from '../../shared/types/tour'
import { formatCurrencyVND } from '../../shared/utils/format'

interface BotReplyMessage {
  id: string
  sender: 'user' | 'bot'
  text: string
  suggestedTours?: Tour[]
  showCskhCta?: boolean
}

interface ClientChatbotProps {
  tours: Tour[]
  orders: BookingOrder[]
  currentUser: UserProfile | null
  supportThreads: SupportThread[]
  onSelectTour: (tourId: string) => void
  onRequireLogin: () => void
  onNavigate: (path: string) => void
  onSendSupportMessage: (payload: {
    customerName: string
    customerEmail: string
    customerPhone: string
    subject: string
    content: string
    threadId?: string
    botReplyText?: string
    silent?: boolean
  }) => string
}

const STOP_WORDS = new Set([
  'co',
  'tour',
  'nao',
  'khong',
  'ko',
  'kh',
  'o',
  'tai',
  'cho',
  'hoi',
  've',
  'gia',
  'bao',
  'nhieu',
  'di',
  'muon',
  'dat',
  'toi',
  'minh',
  'em',
  'anh',
  'chi',
  'ban',
  'a',
  'nhe',
  'nha',
  'voi',
  'la',
  'gi',
  'du',
  'lich',
  'trong',
  'nuoc',
  'cac',
  'nhung',
  'mot',
  'tim',
  'xem',
  'giup',
  'tu',
  'van',
  'khach',
  'hang',
  'san',
  'do',
  'an',
  'rieng',
  'gom',
  'bua',
  'com',
  'phong',
  'xe',
  'duoc',
  'can',
  'hay',
  'nhu',
  'the',
  'them',
  'mang',
  'theo',
  'thue',
  'mua',
  'phi',
])

const BOT_FALLBACK_TEXT =
  'Vui lòng liên hệ với chăm sóc khách hàng để biết thêm thông tin chi tiết'

function normalizeVi(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function ClientChatbot({
  tours,
  orders,
  currentUser,
  supportThreads,
  onSelectTour,
  onRequireLogin,
  onNavigate,
  onSendSupportMessage,
}: ClientChatbotProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'bot' | 'cskh'>('bot')
  const [botInput, setBotInput] = useState('')
  const [botMessages, setBotMessages] = useState<BotReplyMessage[]>([
    {
      id: 'bot-welcome',
      sender: 'bot',
      text: 'Xin chào! Tôi là Mini Thalassa. Tôi có thể trả lời thông tin các tour 34 tỉnh thành, chương trình ưu đãi đang mở, quy định đặt cọc / danh sách chờ hoặc kết nối bạn với Chăm sóc khách hàng.',
      showCskhCta: true,
    },
  ])

  const [cskhMessageInput, setCskhMessageInput] = useState('')
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null)

  const activeTours = useMemo(() => tours.filter((t) => !t.daXoaMem), [tours])

  const userSupportThread = useMemo(() => {
    if (activeThreadId) {
      const byId = supportThreads.find((t) => t.id === activeThreadId)
      if (byId) return byId
    }
    if (currentUser?.email) {
      return (
        supportThreads.find(
          (t) => t.customerEmail.toLowerCase() === currentUser.email.toLowerCase(),
        ) ?? null
      )
    }
    return null
  }, [supportThreads, activeThreadId, currentUser])

  const formatTourPromoLine = (tour: Tour): string => {
    const camp = PROMO_CAMPAIGNS.find((c) => c.id === tour.chuongTrinhUuDai)
    if (tour.giaGoc && tour.giaGoc > tour.gia) {
      const pct = Math.round(((tour.giaGoc - tour.gia) / tour.giaGoc) * 100)
      return `Ưu đãi ${camp ? camp.tag : 'Giá sốc'}: giảm ${pct}% (từ ${formatCurrencyVND(tour.giaGoc)} còn ${formatCurrencyVND(tour.gia)}${tour.suatUuDai ? `, còn ${tour.suatUuDai} suất` : ''})`
    }
    return `Giá: ${formatCurrencyVND(tour.gia)} / khách`
  }

  const buildBotAnswer = (rawQuestion: string): BotReplyMessage => {
    const norm = normalizeVi(rawQuestion)
    const tokens = norm.split(' ').filter((w) => w.length >= 2 && !STOP_WORDS.has(w))

    // 1. Hỏi về đơn hàng cá nhân
    if (
      norm.includes('don cua toi') ||
      norm.includes('kiem tra don') ||
      norm.includes('ma don')
    ) {
      if (!currentUser || currentUser.role === 'admin' || currentUser.role === 'cskh') {
        return {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: 'Để kiểm tra tình trạng đơn đặt tour hoặc danh sách chờ của riêng bạn, vui lòng đăng nhập bằng tài khoản Khách hàng (/login) rồi mở mục "Đơn của tôi". Nếu cần hỗ trợ sâu hơn, hãy nhấn nút "Liên hệ Chăm sóc khách hàng".',
          showCskhCta: true,
        }
      }
      const mine = orders.filter((o) => o.userId === currentUser.id)
      if (mine.length === 0) {
        return {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: `Chào ${currentUser.hoTen}, tài khoản của bạn hiện chưa có đơn đặt tour nào. Bạn muốn Mini Thalassa gợi ý tour ở tỉnh thành nào?`,
          showCskhCta: true,
        }
      }
      const summary = mine
        .slice(0, 4)
        .map(
          (o) =>
            `• ${o.maDon}: ${o.tenTour} (${ORDER_STATUS_META[o.trangThai].label} · KH ${o.ngayKhoiHanh})`,
        )
        .join('\n')
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: `Bạn hiện có ${mine.length} đơn:\n${summary}\nLưu ý: vui lòng xác nhận đi tour và thanh toán đủ trước khởi hành 2 ngày tại mục "Đơn của tôi".`,
        showCskhCta: true,
      }
    }

    // 2. Hỏi về danh sách chờ / đặt cọc / quy định 2 ngày / mất cọc
    if (
      norm.includes('danh sach cho') ||
      norm.includes('cho trong') ||
      norm.includes('dat coc') ||
      norm.includes('mat coc') ||
      norm.includes('2 ngay') ||
      norm.includes('xac nhan di')
    ) {
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: 'Quy định đặt tour & Danh sách chờ tại THALASSA:\n• Khi tour không đủ chỗ trống (VD: còn 1 chỗ nhưng đặt 2 khách), bạn có thể bấm "Đăng ký danh sách chờ" ngay tại trang chi tiết tour.\n• Khách đã đặt tour cần đặt cọc trước và xác nhận đi tour + thanh toán đủ trước ngày khởi hành 2 ngày.\n• Nếu quá hạn không xác nhận & thanh toán, đơn sẽ bị mất cọc và hệ thống tự động chuyển suất cho khách trong Danh sách chờ.',
        showCskhCta: true,
      }
    }

    // 3. Hỏi về số lượng xe, khách sạn liên kết, vé tham quan, hotline (chỉ khi hỏi đúng thông tin có sẵn)
    const asksFleet =
      norm.includes('xe du lich') ||
      norm.includes('doi xe') ||
      norm.includes('so xe') ||
      norm.includes('bao nhieu xe') ||
      norm.includes('xe dang trong')
    const asksHotelList =
      norm.includes('khach san lien ket') ||
      norm.includes('danh sach khach san') ||
      norm.includes('bao nhieu khach san') ||
      norm.includes('con phong') ||
      norm.includes('phong trong')
    const asksTicketQuota =
      norm.includes('ve tham quan') ||
      norm.includes('bao nhieu ve') ||
      norm.includes('diem tham quan')
    const asksHotline =
      norm.includes('hotline') ||
      norm.includes('lien he cskh') ||
      norm.includes('cham soc khach hang')

    if (asksFleet || asksHotelList || asksTicketQuota || asksHotline) {
      const idleVehicles = INITIAL_FLEET_VEHICLES.filter(
        (v) => v.trangThai === 'dang_trong',
      ).length
      const freeRooms = INITIAL_PARTNER_HOTELS.reduce(
        (s, h) => s + Math.max(0, h.tongPhong - h.phongDaDat),
        0,
      )
      const freeTickets = INITIAL_ATTRACTION_TICKETS.reduce(
        (s, tk) => s + Math.max(0, tk.tongVeNgay - tk.daXuat),
        0,
      )
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: `Thông tin vận hành THALASSA:\n• Đội xe: ${INITIAL_FLEET_VEHICLES.length} xe du lịch (${idleVehicles} xe đang trống sẵn sàng).\n• Khách sạn liên kết: ${INITIAL_PARTNER_HOTELS.length} cơ sở (còn ${freeRooms} phòng trống).\n• Vé tham quan: còn ${freeTickets} vé tại ${INITIAL_ATTRACTION_TICKETS.length} điểm du lịch.\n• Hotline 24/7: 1900 6868 hoặc nhấn "Liên hệ Chăm sóc khách hàng" để kiểm tra chi tiết tuyến cụ thể.`,
        showCskhCta: true,
      }
    }

    // 4. Hỏi theo vùng miền
    const regionChecks: { key: TourRegion; phrase: string }[] = [
      { key: 'mien_bac', phrase: 'mien bac' },
      { key: 'mien_trung', phrase: 'mien trung' },
      { key: 'mien_nam', phrase: 'mien nam' },
      { key: 'mien_tay', phrase: 'mien tay' },
    ]
    const matchedRegion = regionChecks.find((r) => norm.includes(r.phrase))
    if (matchedRegion && tokens.length <= 3) {
      const regionTours = activeTours.filter(
        (t) => inferTourRegion(t.diemDen, t.khuVuc) === matchedRegion.key,
      )
      const list = regionTours
        .slice(0, 4)
        .map(
          (t) =>
            `• ${t.tenTour} (${t.diemDen} · ${t.soNgay} ngày · ${formatTourPromoLine(t)})`,
        )
        .join('\n')
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: `Hiện có ${regionTours.length} tour khu vực ${TOUR_REGION_LABELS[matchedRegion.key]}:\n${list}`,
        suggestedTours: regionTours.slice(0, 3),
        showCskhCta: true,
      }
    }

    // 5. Hỏi về khuyến mãi / ưu đãi / giảm giá
    const asksPromo =
      norm.includes('uu dai') ||
      norm.includes('khuyen mai') ||
      norm.includes('giam gia') ||
      norm.includes('gia soc')
    if (asksPromo && tokens.every((tk) => ['uu', 'dai', 'khuyen', 'mai', 'giam', 'gia', 'soc', 'chuong', 'trinh', 'nao'].includes(tk))) {
      const promoList = PROMO_CAMPAIGNS.map(
        (c) => `• ${c.tag}: ${c.discountBadge} — ${c.giftNote}`,
      ).join('\n')
      const discountedTours = activeTours
        .filter((t) => t.giaGoc && t.giaGoc > t.gia)
        .slice(0, 4)
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: `THALASSA đang chạy ${PROMO_CAMPAIGNS.length} chương trình ưu đãi du lịch trong nước:\n${promoList}`,
        suggestedTours: discountedTours,
        showCskhCta: true,
      }
    }

    // 6. Hỏi theo mức giá / giá tốt
    if (
      norm.includes('gia tot') ||
      norm.includes('gia re') ||
      norm.includes('duoi 2 trieu') ||
      norm.includes('duoi 3 trieu') ||
      norm.includes('tiet kiem')
    ) {
      const maxBudget = norm.includes('duoi 2 trieu') ? 2000000 : 3000000
      const budgetTours = activeTours
        .filter((t) => t.gia <= maxBudget)
        .sort((a, b) => a.gia - b.gia)
      const list = budgetTours
        .slice(0, 4)
        .map((t) => `• ${t.tenTour} (${t.diemDen}) — ${formatTourPromoLine(t)}`)
        .join('\n')
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: `Các tour tiết kiệm (dưới ${formatCurrencyVND(maxBudget)}):\n${list}`,
        suggestedTours: budgetTours.slice(0, 3),
        showCskhCta: true,
      }
    }

    // 7. Khớp từ khóa thông minh theo nguyên từ trên tên tour, tỉnh thành, mã tour
    if (tokens.length > 0) {
      const scoredTours = activeTours
        .map((tour) => {
          const scheduleText = tour.lichTrinh
            .map((d) => `${d.title} ${d.diemDen ?? ''}`)
            .join(' ')
          const paddedTitleAndDest = ` ${normalizeVi(`${tour.tenTour} ${tour.diemDen} ${tour.maTour ?? ''}`)} `
          const paddedSchedule = ` ${normalizeVi(scheduleText)} `
          let titleDestScore = 0
          let scheduleScore = 0

          for (const tk of tokens) {
            const word = ` ${tk} `
            if (paddedTitleAndDest.includes(word)) titleDestScore += 3
            else if (paddedSchedule.includes(word)) scheduleScore += 1
          }
          // Ưu tiên nếu cả cụm từ liền kề khớp (VD: "phu quoc", "ha long", "da lat")
          for (let i = 0; i < tokens.length - 1; i++) {
            const pair = ` ${tokens[i]} ${tokens[i + 1]} `
            if (paddedTitleAndDest.includes(pair)) titleDestScore += 8
            else if (paddedSchedule.includes(pair)) scheduleScore += 4
          }
          const score = titleDestScore + scheduleScore
          return { tour, score, titleDestScore, scheduleScore }
        })
        .filter((item) => item.titleDestScore >= 3 || item.scheduleScore >= 4)
        .sort((a, b) => b.score - a.score)

      if (scoredTours.length > 0) {
        const topTours = scoredTours.slice(0, 3).map((x) => x.tour)
        const details = topTours
          .map(
            (t) =>
              `• ${t.tenTour} (${t.maTour ?? t.id})\n  Điểm đến: ${t.diemDen} · ${t.soNgay} ngày · Khởi hành: ${t.ngayKhoiHanh} · Còn ${t.soChoConLai} chỗ\n  ${formatTourPromoLine(t)}`,
          )
          .join('\n')
        return {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: `Mini Thalassa tìm thấy ${scoredTours.length} tour phù hợp:\n${details}`,
          suggestedTours: topTours,
          showCskhCta: true,
        }
      }
    }

    // 8. Hỏi chung về tất cả tour / 34 tỉnh thành
    if (norm.includes('bao nhieu tour') || norm.includes('tat ca tour') || norm.includes('34 tinh')) {
      const promoCount = activeTours.filter((t) => t.giaGoc && t.giaGoc > t.gia).length
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: `Hiện THALASSA có ${activeTours.length} tour du lịch phủ đủ 34 tỉnh thành Việt Nam, trong đó có ${promoCount} tour đang áp dụng ưu đãi giảm giá thuộc ${PROMO_CAMPAIGNS.length} chương trình khuyến mãi. Bạn muốn hỏi cụ thể tỉnh/thành phố nào?`,
        suggestedTours: activeTours.slice(0, 3),
        showCskhCta: true,
      }
    }

    // 9. Mặc định khi thông tin chưa có sẵn trên Web
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text: BOT_FALLBACK_TEXT,
      showCskhCta: true,
    }
  }

  const triggerLoginGate = () => {
    setIsOpen(false)
    onRequireLogin()
  }

  const sendBotQuestion = (text: string) => {
    if (!currentUser) {
      triggerLoginGate()
      return
    }
    const clean = text.trim()
    if (!clean) return
    const userMsg: BotReplyMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: clean,
    }
    const botReply = buildBotAnswer(clean)
    setBotMessages((prev) => [...prev, userMsg, botReply])
    setBotInput('')

    // Tự động đẩy tin nhắn khách hỏi ở Chatbot sang hộp thoại CSKH để kiểm soát
    const loggedId = onSendSupportMessage({
      customerName: currentUser.hoTen,
      customerEmail: currentUser.email,
      customerPhone: currentUser.soDienThoai,
      subject:
        userSupportThread?.subject ??
        (clean.length > 52 ? `${clean.slice(0, 52)}...` : clean),
      content: clean,
      threadId: userSupportThread?.id,
      botReplyText: botReply.text,
      silent: true,
    })
    setActiveThreadId(loggedId)
  }

  const handleBotSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser) {
      triggerLoginGate()
      return
    }
    sendBotQuestion(botInput)
  }

  const handleCskhSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!currentUser) {
      triggerLoginGate()
      return
    }
    const msg = cskhMessageInput.trim()
    if (!msg) return

    const threadId = onSendSupportMessage({
      customerName: currentUser.hoTen,
      customerEmail: currentUser.email,
      customerPhone: currentUser.soDienThoai,
      subject:
        userSupportThread?.subject ??
        (msg.length > 52 ? `${msg.slice(0, 52)}...` : msg),
      content: msg,
      threadId: userSupportThread?.id,
    })
    setActiveThreadId(threadId)
    setCskhMessageInput('')
  }

  const renderLoginRequiredGate = () => (
    <div className="chatbot-auth-gate">
      <strong>🔒 Yêu cầu đăng nhập</strong>
      <p>
        Vui lòng đăng nhập tài khoản để đặt câu hỏi cho <strong>Mini Thalassa</strong> và
        trao đổi trực tiếp với bộ phận <strong>Chăm sóc khách hàng</strong>.
      </p>
      <div className="chatbot-auth-actions">
        <button
          type="button"
          className="btn btn-primary btn-sm"
          onClick={triggerLoginGate}
        >
          Đăng nhập ngay
        </button>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => {
            setIsOpen(false)
            onNavigate('/register')
          }}
        >
          Đăng ký tài khoản
        </button>
      </div>
    </div>
  )

  const hasCskhReply = Boolean(
    userSupportThread &&
      userSupportThread.status === 'da_phan_hoi' &&
      userSupportThread.messages.some((m) => m.sender === 'cskh'),
  )

  return (
    <div className="chatbot-dock">
      {isOpen && (
        <section
          className="card chatbot-window"
          aria-label="Mini Thalassa & Hỗ trợ Chăm sóc khách hàng"
        >
          <div className="chatbot-header">
            <div className="chatbot-header-brand">
              <img
                src="/mini-thalassa-mascot.png"
                alt="Mini Thalassa"
                className="chatbot-mascot-avatar"
              />
              <div>
                <strong>Mini Thalassa</strong>
                <span>Giải đáp tour &amp; Kết nối CSKH 24/7</span>
              </div>
            </div>
            <button
              type="button"
              className="chatbot-close-btn"
              onClick={() => setIsOpen(false)}
              aria-label="Thu gọn Mini Thalassa"
            >
              ×
            </button>
          </div>

          <div className="chatbot-mode-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'bot'}
              className={`chatbot-mode-tab ${activeTab === 'bot' ? 'active' : ''}`}
              onClick={() => setActiveTab('bot')}
            >
              Mini Thalassa
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'cskh'}
              className={`chatbot-mode-tab ${activeTab === 'cskh' ? 'active' : ''}`}
              onClick={() => setActiveTab('cskh')}
            >
              Chăm sóc khách hàng
            </button>
          </div>

          {!currentUser ? (
            <>
              <div className="chatbot-messages">
                <div className="chatbot-bubble-wrap bot">
                  <div className="chatbot-bubble bot">
                    Xin chào! Tôi là <strong>Mini Thalassa</strong>. Tôi có thể tư vấn các
                    tour 34 tỉnh thành, chương trình ưu đãi và kết nối bộ phận Chăm sóc
                    khách hàng.
                  </div>
                </div>
                {renderLoginRequiredGate()}
              </div>

              <form className="chatbot-input-row" onSubmit={handleBotSubmit}>
                <input
                  type="text"
                  className="input-control"
                  disabled
                  placeholder="Vui lòng đăng nhập để đặt câu hỏi..."
                  value=""
                  readOnly
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Đăng nhập
                </button>
              </form>
            </>
          ) : activeTab === 'bot' ? (
            <>
              <div className="chatbot-messages">
                {botMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`chatbot-bubble-wrap ${msg.sender}`}
                  >
                    <div className={`chatbot-bubble ${msg.sender}`}>
                      {msg.text.split('\n').map((line, i) => (
                        <div key={i}>{line}</div>
                      ))}

                      {msg.suggestedTours && msg.suggestedTours.length > 0 && (
                        <div className="chatbot-tour-list">
                          {msg.suggestedTours.map((t) => (
                            <div key={t.id} className="chatbot-tour-mini">
                              <div>
                                <strong>{t.tenTour}</strong>
                                <span>
                                  {t.diemDen} · {formatCurrencyVND(t.gia)} · Còn{' '}
                                  {t.soChoConLai} chỗ
                                </span>
                              </div>
                              <button
                                type="button"
                                className="btn btn-primary btn-xs"
                                onClick={() => {
                                  setIsOpen(false)
                                  onSelectTour(t.id)
                                }}
                              >
                                Xem
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {msg.sender === 'bot' && msg.showCskhCta && (
                        <button
                          type="button"
                          className="chatbot-cskh-inline-btn"
                          onClick={() => setActiveTab('cskh')}
                        >
                          🎧 Liên hệ Chăm sóc khách hàng
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="chatbot-quick-chips">
                {[
                  'Phú Quốc có tour nào?',
                  'Tour đang ưu đãi',
                  'Tour giá tốt',
                  'Quy định danh sách chờ',
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="chatbot-chip-btn"
                    onClick={() => sendBotQuestion(chip)}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form className="chatbot-input-row" onSubmit={handleBotSubmit}>
                <input
                  type="text"
                  className="input-control"
                  placeholder="Hỏi Mini Thalassa về tour, giá, ưu đãi..."
                  value={botInput}
                  onChange={(e) => setBotInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Gửi
                </button>
              </form>
            </>
          ) : (
            <div className="chatbot-cskh-pane">
              <div className="chatbot-cskh-note">
                Kết nối trực tiếp với nhân viên <strong>Chăm sóc khách hàng</strong> để
                hỏi sâu hơn về lịch trình, xe đưa đón, phòng khách sạn hoặc vé tham quan.
              </div>

              {userSupportThread ? (
                <div className="chatbot-messages">
                  {userSupportThread.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`chatbot-bubble-wrap ${
                        m.sender === 'customer' ? 'user' : 'bot'
                      }`}
                    >
                      <div
                        className={`chatbot-bubble ${
                          m.sender === 'customer' ? 'user' : 'bot'
                        }`}
                      >
                        <div style={{ fontSize: 11, opacity: 0.75, marginBottom: 3 }}>
                          {m.senderName} · {m.timestamp}
                        </div>
                        <div>{m.content}</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="chatbot-cskh-intro">
                  <div style={{ fontSize: 12.5, color: 'var(--text-muted)' }}>
                    Xin chào <strong>{currentUser.hoTen}</strong>, hãy nhập câu hỏi bên
                    dưới — tin nhắn sẽ được chuyển thẳng tới trang Chăm sóc khách hàng.
                  </div>
                </div>
              )}

              <form className="chatbot-input-row" onSubmit={handleCskhSubmit}>
                <input
                  type="text"
                  className="input-control"
                  required
                  placeholder="Nhập nội dung cần CSKH hỗ trợ..."
                  value={cskhMessageInput}
                  onChange={(e) => setCskhMessageInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  Gửi CSKH
                </button>
              </form>
            </div>
          )}
        </section>
      )}

      <button
        type="button"
        className="chatbot-mascot-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label="Mở Mini Thalassa"
      >
        <img
          src="/mini-thalassa-mascot.png"
          alt="Mini Thalassa"
          className="chatbot-mascot-img"
        />
        <span className="chatbot-mascot-pill">Mini Thalassa</span>
        {hasCskhReply && !isOpen && <span className="chatbot-unread-dot" />}
      </button>
    </div>
  )
}
