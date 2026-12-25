import thalassaLogoNavy from '../../assets/thalassa-logo-navy.png'

interface ClientFooterProps {
  onNavigate: (path: string) => void
}

export function ClientFooter({ onNavigate }: ClientFooterProps) {
  const scrollToSection = (sectionId: string) => {
    if (window.location.pathname !== '/') {
      onNavigate('/')
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
      }, 120)
      return
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <footer className="client-footer" aria-label="Chân trang THALASSA">
      <div className="container client-footer-grid">
        <div className="footer-brand-col">
          <img
            src={thalassaLogoNavy}
            alt="THALASSA"
            className="footer-logo-img"
          />
          <strong className="footer-company-name">
            Công ty Du lịch Nội địa THALASSA
          </strong>
          <ul className="footer-contact-list">
            <li>190 Pasteur, Quận 3, TP. Hồ Chí Minh</li>
            <li>lienhe@thalassa.vn</li>
            <li>Chuyên tour du lịch trong nước 3 miền</li>
          </ul>

          <div className="footer-hotline-wrap">
            <span className="footer-hotline-badge">Hotline 1900 6868</span>
            <span className="footer-hotline-note">Tổng đài miễn phí 24/7</span>
          </div>
        </div>

        <div className="footer-col">
          <h3 className="footer-col-title">THÔNG TIN</h3>
          <ul className="footer-links">
            <li>
              <button type="button" onClick={() => scrollToSection('about-thalassa')}>
                Về chúng tôi
              </button>
            </li>
            <li>
              <button type="button" onClick={() => scrollToSection('promo-section')}>
                Ưu đãi & Khuyến mãi
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/tours')}>
                Danh sách tour trong nước
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('/member')}>
                Tra cứu đơn của tôi
              </button>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h3 className="footer-col-title">ĐIỀU KIỆN - ĐIỀU KHOẢN</h3>
          <ul className="footer-links">
            <li>
              <button type="button" onClick={() => scrollToSection('about-thalassa')}>
                Chính sách đặt & hoàn hủy tour
              </button>
            </li>
            <li>
              <button type="button" onClick={() => scrollToSection('about-thalassa')}>
                Chính sách bảo mật thông tin
              </button>
            </li>
            <li>
              <button type="button" onClick={() => scrollToSection('about-thalassa')}>
                Thỏa thuận sử dụng dịch vụ
              </button>
            </li>
            <li>
              <button type="button" onClick={() => scrollToSection('about-thalassa')}>
                Hướng dẫn thanh toán đặt cọc
              </button>
            </li>
          </ul>
        </div>

        <div className="footer-col">
          <h3 className="footer-col-title">CHỨNG NHẬN</h3>
          <div className="footer-badges-row">
            <span className="footer-cert-pill">Lữ hành Nội địa Uy tín</span>
            <span className="footer-cert-pill green">Cam kết Giá minh bạch</span>
          </div>

          <h3 className="footer-col-title" style={{ marginTop: 18 }}>
            CHẤP NHẬN THANH TOÁN
          </h3>
          <div className="footer-pay-grid">
            <span className="footer-pay-chip">VISA</span>
            <span className="footer-pay-chip">Mastercard</span>
            <span className="footer-pay-chip">VNPAY</span>
            <span className="footer-pay-chip">MoMo</span>
            <span className="footer-pay-chip">ZaloPay</span>
            <span className="footer-pay-chip">ATM Nội địa</span>
          </div>
        </div>
      </div>

      <div className="client-footer-bottom">
        <div className="container client-footer-bottom-inner">
          <span>© 2026 THALASSA — Du lịch Nội địa Việt Nam.</span>
          <span>Hỗ trợ đặt tour toàn quốc · Bắc – Trung – Nam – Miền Tây</span>
        </div>
      </div>
    </footer>
  )
}
