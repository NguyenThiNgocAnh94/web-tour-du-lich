import type { BookingOrder, Tour, TourRegion, UserProfile } from '../types/tour'

export const DESTINATION_CITY_DIRECTORY: string[] = [
  'Quảng Ninh',
  'Đà Nẵng',
  'Phú Quốc',
  'Lào Cai',
  'Lâm Đồng',
  'Khánh Hòa',
  'Bình Định',
  'Sơn La',
  'Cần Thơ',
  'Côn Đảo',
  'Hà Nội',
  'TP. Hồ Chí Minh',
  'Huế',
  'Ninh Bình',
]

export function inferTourRegion(
  diemDen: string,
  explicitRegion?: TourRegion,
): TourRegion {
  if (explicitRegion) return explicitRegion
  const normalized = diemDen.toLowerCase()
  if (
    normalized.includes('cần thơ') ||
    normalized.includes('an giang') ||
    normalized.includes('bến tre') ||
    normalized.includes('tiền giang') ||
    normalized.includes('cà mau') ||
    normalized.includes('đồng tháp') ||
    normalized.includes('miền tây')
  ) {
    return 'mien_tay'
  }
  if (
    normalized.includes('phú quốc') ||
    normalized.includes('hồ chí minh') ||
    normalized.includes('vũng tàu') ||
    normalized.includes('côn đảo') ||
    normalized.includes('tây ninh') ||
    normalized.includes('bình thuận') ||
    normalized.includes('miền nam')
  ) {
    return 'mien_nam'
  }
  if (
    normalized.includes('đà nẵng') ||
    normalized.includes('hội an') ||
    normalized.includes('khánh hòa') ||
    normalized.includes('nha trang') ||
    normalized.includes('bình định') ||
    normalized.includes('quy nhơn') ||
    normalized.includes('lâm đồng') ||
    normalized.includes('đà lạt') ||
    normalized.includes('huế') ||
    normalized.includes('miền trung')
  ) {
    return 'mien_trung'
  }
  return 'mien_bac'
}

export const INITIAL_TOURS: Tour[] = [
  {
    id: 'tour-1',
    tenTour: 'Khám phá Vịnh Hạ Long — Du thuyền 5 sao',
    diemDen: 'Quảng Ninh',
    khuVuc: 'mien_bac',
    soNgay: 3,
    ngayKhoiHanh: '20/12/2026',
    ngayKhoiHanhList: ['20/12/2026', '27/12/2026', '03/01/2027'],
    gia: 4250000,
    soChoToiDa: 24,
    soChoConLai: 8,
    moTa: 'Trải nghiệm nghỉ dưỡng trên du thuyền giữa kỳ quan thiên nhiên thế giới, chèo kayak hang Luồn và ngắm bình minh trên boong tàu.',
    thumbnailTheme: 'halong',
    ngayCapNhatGanNhat: '18/12/2026',
    lichTrinh: [
      {
        day: 1,
        title: 'Hà Nội — Cảng Tuần Châu — Vịnh Hạ Long',
        diemDen: 'Cảng Tuần Châu · Hang Sửng Sốt',
        description:
          'Đón khách tại điểm hẹn, lên du thuyền nhận phòng, thưởng thức bữa trưa hải sản và thăm hang Sửng Sốt.',
      },
      {
        day: 2,
        title: 'Đảo Ti Tốp — Hang Luồn — Làng ngọc trai',
        diemDen: 'Đảo Ti Tốp · Hang Luồn',
        description:
          'Tập thái cực quyền buổi sáng, chèo kayak khám phá hang Luồn, tắm biển tại đảo Ti Tốp và tiệc hoàng hôn.',
      },
      {
        day: 3,
        title: 'Làng chài Vung Viêng — Trở về Hà Nội',
        diemDen: 'Làng chài Vung Viêng · Hạ Long',
        description:
          'Thăm làng chài truyền thống bằng thuyền nan, dùng bữa trưa nhẹ trên tàu và xe đưa về lại điểm xuất phát.',
      },
    ],
  },
  {
    id: 'tour-2',
    tenTour: 'Đà Nẵng — Bà Nà Hills — Phố cổ Hội An',
    diemDen: 'Đà Nẵng',
    khuVuc: 'mien_trung',
    soNgay: 4,
    ngayKhoiHanh: '22/12/2026',
    ngayKhoiHanhList: ['22/12/2026', '29/12/2026', '05/01/2027'],
    gia: 5490000,
    soChoToiDa: 30,
    soChoConLai: 12,
    moTa: 'Hành trình di sản miền Trung kết hợp nghỉ dưỡng biển Mỹ Khê, Cầu Vàng Bà Nà Hills và đêm đèn lồng Hội An.',
    thumbnailTheme: 'danang',
    ngayCapNhatGanNhat: '19/12/2026',
    lichTrinh: [
      {
        day: 1,
        title: 'Đến Đà Nẵng — Bán đảo Sơn Trà — Biển Mỹ Khê',
        diemDen: 'Bán đảo Sơn Trà · Biển Mỹ Khê',
        description:
          'Nhận phòng khách sạn ven biển, viếng chùa Linh Ứng và tự do dạo cầu Rồng về đêm.',
      },
      {
        day: 2,
        title: 'Khu du lịch Bà Nà Hills — Cầu Vàng',
        diemDen: 'Bà Nà Hills · Cầu Vàng',
        description:
          'Đi cáp treo lên đỉnh Núi Chúa, check-in Cầu Vàng, Làng Pháp và vui chơi tại Fantasy Park.',
      },
      {
        day: 3,
        title: 'Ngũ Hành Sơn — Rừng dừa Bảy Mẫu — Phố cổ Hội An',
        diemDen: 'Ngũ Hành Sơn · Phố cổ Hội An',
        description:
          'Thăm làng đá mỹ nghệ, trải nghiệm thuyền thúng và thả hoa đăng tại phố cổ Hội An.',
      },
      {
        day: 4,
        title: 'Chợ Hàn — Mua sắm đặc sản — Kết thúc tour',
        diemDen: 'Chợ Hàn · Trung tâm Đà Nẵng',
        description:
          'Thưởng thức mì Quảng, mua sắm đặc sản địa phương và tiễn đoàn ra sân bay.',
      },
    ],
  },
  {
    id: 'tour-3',
    tenTour: 'Đảo ngọc Phú Quốc — Cáp treo Hòn Thơm',
    diemDen: 'Phú Quốc',
    khuVuc: 'mien_nam',
    soNgay: 3,
    ngayKhoiHanh: '25/12/2026',
    ngayKhoiHanhList: ['25/12/2026', '01/01/2027', '10/01/2027'],
    gia: 6150000,
    soChoToiDa: 20,
    soChoConLai: 6,
    moTa: 'Khám phá Nam Đảo, lặn ngắm san hô 4 đảo, đi cáp treo vượt biển dài nhất thế giới và ngắm hoàng hôn Sunset Town.',
    thumbnailTheme: 'phuquoc',
    ngayCapNhatGanNhat: '20/12/2026',
    lichTrinh: [
      {
        day: 1,
        title: 'Phú Quốc — Dinh Cậu — Chợ đêm Dương Đông',
        diemDen: 'Dinh Cậu · Dương Đông',
        description:
          'Đón khách tại sân bay Phú Quốc, tham quan Dinh Cậu và thưởng thức ẩm thực chợ đêm.',
      },
      {
        day: 2,
        title: 'Cano 4 đảo — Lặn ngắm san hô — Cáp treo Hòn Thơm',
        diemDen: 'Hòn Mây Rút · Đảo Hòn Thơm',
        description:
          'Trải nghiệm lặn biển Hòn Mây Rút, Hòn Gầm Ghì và đi cáp treo ngắm toàn cảnh Nam Đảo.',
      },
      {
        day: 3,
        title: 'Nhà thùng nước mắm — Suối Tranh — Tiễn đoàn',
        diemDen: 'Suối Tranh · Nam Đảo Phú Quốc',
        description:
          'Tham quan cơ sở sản xuất nước mắm truyền thống, vườn tiêu và ra sân bay.',
      },
    ],
  },
  {
    id: 'tour-4',
    tenTour: 'Sapa — Đỉnh Fansipan — Bản Cát Cát',
    diemDen: 'Lào Cai',
    khuVuc: 'mien_bac',
    soNgay: 3,
    ngayKhoiHanh: '28/12/2026',
    ngayKhoiHanhList: ['28/12/2026', '04/01/2027', '11/01/2027'],
    gia: 3290000,
    soChoToiDa: 25,
    soChoConLai: 15,
    moTa: 'Săn mây trên nóc nhà Đông Dương, tìm hiểu văn hóa bản địa tại bản Cát Cát và thưởng thức lẩu cá hồi Sapa.',
    thumbnailTheme: 'sapa',
    ngayCapNhatGanNhat: '17/12/2026',
    lichTrinh: [
      {
        day: 1,
        title: 'Hà Nội — Sapa — Bản Cát Cát',
        diemDen: 'Thị xã Sapa · Bản Cát Cát',
        description:
          'Di chuyển cao tốc lên Sapa, nhận phòng khách sạn và dạo bộ khám phá bản Cát Cát.',
      },
      {
        day: 2,
        title: 'Chinh phục đỉnh Fansipan — Núi Hàm Rồng',
        diemDen: 'Đỉnh Fansipan · Núi Hàm Rồng',
        description:
          'Đi tàu hỏa leo núi Mường Hoa và cáp treo chinh phục cột mốc 3.143m.',
      },
      {
        day: 3,
        title: 'Cổng trời Ô Quy Hồ — Trở về Hà Nội',
        diemDen: 'Đèo Ô Quy Hồ · Lào Cai',
        description:
          'Ngắm cảnh đèo Ô Quy Hồ buổi sáng, mua đặc sản vùng cao và lên xe về Hà Nội.',
      },
    ],
  },
  {
    id: 'tour-5',
    tenTour: 'Đà Lạt mộng mơ — Săn mây Cầu Đất',
    diemDen: 'Lâm Đồng',
    khuVuc: 'mien_trung',
    soNgay: 3,
    ngayKhoiHanh: '30/12/2026',
    ngayKhoiHanhList: ['30/12/2026', '08/01/2027', '15/01/2027'],
    gia: 2890000,
    soChoToiDa: 28,
    soChoConLai: 11,
    moTa: 'Hít thở không khí se lạnh phố núi, đồi chè Cầu Đất, thác Datanla và thưởng thức ẩm thực chợ đêm Đà Lạt.',
    thumbnailTheme: 'dalat',
    ngayCapNhatGanNhat: '18/12/2026',
    lichTrinh: [
      {
        day: 1,
        title: 'Đà Lạt — Quảng trường Lâm Viên — Hồ Xuân Hương',
        diemDen: 'Hồ Xuân Hương · Ga Đà Lạt',
        description:
          'Nhận phòng, tham quan Ga Đà Lạt cổ kính và tự do dạo chợ đêm Âm Phủ.',
      },
      {
        day: 2,
        title: 'Săn mây Cầu Đất — Thiền viện Trúc Lâm — Thác Datanla',
        diemDen: 'Đồi chè Cầu Đất · Thác Datanla',
        description:
          'Đón bình minh tại đồi chè Cầu Đất, trải nghiệm máng trượt thác Datanla.',
      },
      {
        day: 3,
        title: 'Vườn dâu công nghệ cao — Mua sắm — Kết thúc tour',
        diemDen: 'Đà Lạt · Lâm Đồng',
        description:
          'Tham quan vườn dâu tây, thưởng thức đặc sản mứt hoa quả và tiễn khách.',
      },
    ],
  },
  {
    id: 'tour-6',
    tenTour: 'Nha Trang — Đảo Bình Ba — VinWonders',
    diemDen: 'Khánh Hòa',
    khuVuc: 'mien_trung',
    soNgay: 4,
    ngayKhoiHanh: '02/01/2027',
    ngayKhoiHanhList: ['02/01/2027', '09/01/2027', '16/01/2027'],
    gia: 4850000,
    soChoToiDa: 24,
    soChoConLai: 9,
    moTa: 'Tận hưởng vịnh biển Nha Trang trong xanh, thưởng thức tôm hùm Bình Ba và vui chơi không giới hạn tại Hòn Tre.',
    thumbnailTheme: 'nhatrang',
    ngayCapNhatGanNhat: '16/12/2026',
    lichTrinh: [
      {
        day: 1,
        title: 'Nha Trang — Tháp Bà Ponagar — Tắm bùn khoáng',
        diemDen: 'Tháp Bà Ponagar · Nha Trang',
        description:
          'Tham quan di tích Chăm Pa cổ kính và thư giãn tắm bùn khoáng nóng.',
      },
      {
        day: 2,
        title: 'Vịnh Nha Phu — Đảo Khỉ — Suối Hoa Lan',
        diemDen: 'Vịnh Nha Phu · Đảo Khỉ',
        description:
          'Đi tàu tham quan vịnh, xem xiếc và thưởng thức hải sản tươi sống.',
      },
      {
        day: 3,
        title: 'Trọn ngày tại VinWonders Hòn Tre',
        diemDen: 'Đảo Hòn Tre · VinWonders',
        description:
          'Vui chơi công viên nước, thủy cung và xem nhạc nước Tata Show.',
      },
      {
        day: 4,
        title: 'Chợ Đầm — Tiễn đoàn',
        diemDen: 'Chợ Đầm · Cam Ranh',
        description:
          'Mua yến sào, nem Ninh Hòa làm quà và di chuyển ra sân bay Cam Ranh.',
      },
    ],
  },
  {
    id: 'tour-7',
    tenTour: 'Quy Nhơn — Kỳ Co — Eo Gió hoang sơ',
    diemDen: 'Bình Định',
    khuVuc: 'mien_trung',
    soNgay: 3,
    ngayKhoiHanh: '06/01/2027',
    ngayKhoiHanhList: ['06/01/2027', '14/01/2027'],
    gia: 3750000,
    soChoToiDa: 20,
    soChoConLai: 14,
    moTa: 'Check-in cung đường ven biển đẹp nhất miền Trung, lặn biển Bãi Dứa và thăm Tháp Đôi.',
    thumbnailTheme: 'nhatrang',
    ngayCapNhatGanNhat: '15/12/2026',
    lichTrinh: [
      {
        day: 1,
        title: 'Quy Nhơn — Ghềnh Ráng Tiên Sa — Tháp Đôi',
        diemDen: 'Ghềnh Ráng · Tháp Đôi Quy Nhơn',
        description: 'Tham quan khu du lịch Ghềnh Ráng, bãi tắm Hoàng Hậu.',
      },
      {
        day: 2,
        title: 'Bãi biển Kỳ Co — Eo Gió — Tịnh xá Ngọc Hòa',
        diemDen: 'Kỳ Co · Eo Gió',
        description: 'Đi cano ra Kỳ Co tắm biển, ngắm hoàng hôn tại Eo Gió.',
      },
      {
        day: 3,
        title: 'Đồi cát Phương Mai — Kết thúc hành trình',
        diemDen: 'Đồi cát Phương Mai · Bình Định',
        description: 'Trải nghiệm trượt cát sáng sớm và tiễn đoàn.',
      },
    ],
  },
  {
    id: 'tour-8',
    tenTour: 'Mộc Châu — Đồi chè trái tim — Thác Dải Yếm',
    diemDen: 'Sơn La',
    khuVuc: 'mien_bac',
    soNgay: 2,
    ngayKhoiHanh: '10/01/2027',
    ngayKhoiHanhList: ['10/01/2027', '17/01/2027'],
    gia: 1950000,
    soChoToiDa: 32,
    soChoConLai: 18,
    moTa: 'Chuyến đi cuối tuần ngắm mùa hoa mận trắng cao nguyên, cầu kính Bạch Long và đồi chè xanh mướt.',
    thumbnailTheme: 'sapa',
    ngayCapNhatGanNhat: '21/12/2026',
    lichTrinh: [
      {
        day: 1,
        title: 'Hà Nội — Đèo Đá Trắng — Thác Dải Yếm — Cầu kính Bạch Long',
        diemDen: 'Thác Dải Yếm · Cầu kính Bạch Long',
        description:
          'Check-in đèo Đá Trắng Hòa Bình, tham quan thác Dải Yếm và cầu kính.',
      },
      {
        day: 2,
        title: 'Đồi chè trái tim — Thung lũng mận Nà Ka — Về Hà Nội',
        diemDen: 'Đồi chè trái tim · Nà Ka Mộc Châu',
        description:
          'Chụp ảnh tại đồi chè, thưởng thức sữa tươi Mộc Châu và quay về.',
      },
    ],
  },
  {
    id: 'tour-9',
    tenTour: 'Cần Thơ — Chợ nổi Cái Răng — Rừng tràm Trà Sư',
    diemDen: 'Cần Thơ',
    khuVuc: 'mien_tay',
    soNgay: 3,
    ngayKhoiHanh: '12/01/2027',
    ngayKhoiHanhList: ['12/01/2027', '19/01/2027', '26/01/2027'],
    gia: 2650000,
    soChoToiDa: 24,
    soChoConLai: 16,
    moTa: 'Khám phá sông nước miệt vườn Miền Tây, trải nghiệm chợ nổi Cái Răng lúc bình minh, vườn cò Bằng Lăng và rừng tràm Trà Sư xanh mát.',
    thumbnailTheme: 'phuquoc',
    ngayCapNhatGanNhat: '21/12/2026',
    lichTrinh: [
      {
        day: 1,
        title: 'TP. Hồ Chí Minh — Mỹ Tho — Bến Tre — Cần Thơ',
        diemDen: 'Cồn Thới Sơn · Bến Ninh Kiều',
        description:
          'Đi đò chèo rạch dừa nước Bến Tre, thưởng thức đờn ca tài tử và dạo bến Ninh Kiều về đêm.',
      },
      {
        day: 2,
        title: 'Chợ nổi Cái Răng — Châu Đốc — Rừng tràm Trà Sư',
        diemDen: 'Chợ nổi Cái Răng · Rừng tràm Trà Sư',
        description:
          'Tham quan chợ nổi buổi sáng sớm, di chuyển An Giang đi xuồng ba lá xuyên rừng tràm Trà Sư.',
      },
      {
        day: 3,
        title: 'Làng nổi Châu Đốc — Vườn trái cây — Kết thúc tour',
        diemDen: 'Châu Đốc · Cần Thơ',
        description:
          'Tham quan miếu Bà Chúa Xứ, mua đặc sản mắm Châu Đốc và quay về điểm đón.',
      },
    ],
  },
  {
    id: 'tour-10',
    tenTour: 'Côn Đảo huyền thoại — Nghỉ dưỡng 5 sao',
    diemDen: 'Côn Đảo',
    khuVuc: 'mien_nam',
    soNgay: 3,
    ngayKhoiHanh: '15/01/2027',
    ngayKhoiHanhList: ['15/01/2027', '22/01/2027'],
    gia: 8950000,
    soChoToiDa: 16,
    soChoConLai: 5,
    moTa: 'Hành trình tâm linh kết hợp nghỉ dưỡng biển hoang sơ tại Côn Đảo, tham quan di tích lịch sử, bãi Đầm Trầu và lặn ngắm san hô Hòn Bảy Cạnh.',
    thumbnailTheme: 'nhatrang',
    ngayCapNhatGanNhat: '22/12/2026',
    lichTrinh: [
      {
        day: 1,
        title: 'Bay thẳng Côn Đảo — Di tích Nhà tù — Nghĩa trang Hàng Dương',
        diemDen: 'Bảo tàng Côn Đảo · Nghĩa trang Hàng Dương',
        description:
          'Đón khách tại sân bay Côn Sơn, nhận phòng resort ven biển và viếng nghĩa trang Hàng Dương.',
      },
      {
        day: 2,
        title: 'Vịnh Côn Sơn — Hòn Bảy Cạnh — Bãi Đầm Trầu',
        diemDen: 'Hòn Bảy Cạnh · Bãi Đầm Trầu',
        description:
          'Đi cano tham quan khu bảo tồn rùa biển, lặn ngắm san hô và tắm biển Đầm Trầu.',
      },
      {
        day: 3,
        title: 'Chợ Côn Đảo — Chùa Núi Một — Tiễn đoàn',
        diemDen: 'Chùa Núi Một · Côn Sơn',
        description:
          'Ngắm toàn cảnh thị trấn từ Vân Sơn Tự, mua hạt bàng Côn Đảo và ra sân bay.',
      },
    ],
  },
]

export const INITIAL_USERS: UserProfile[] = [
  {
    id: 'user-member-1',
    hoTen: 'Nguyễn Minh Anh',
    email: 'minhanh@example.com',
    soDienThoai: '0912345678',
    diaChi: '124 Nguyễn Trãi, Thanh Xuân, Hà Nội',
    role: 'member',
    biKhoa: false,
    ngayTao: '10/10/2026',
  },
  {
    id: 'user-member-2',
    hoTen: 'Trần Quốc Bảo',
    email: 'quocbao@example.com',
    soDienThoai: '0987654321',
    diaChi: '45 Lê Lợi, Quận 1, TP. Hồ Chí Minh',
    role: 'member',
    biKhoa: false,
    ngayTao: '18/10/2026',
  },
  {
    id: 'user-member-3',
    hoTen: 'Lê Thu Hà',
    email: 'thuha@example.com',
    soDienThoai: '0903456123',
    diaChi: '88 Trần Phú, Hải Châu, Đà Nẵng',
    role: 'member',
    biKhoa: true,
    ngayTao: '02/11/2026',
  },
  {
    id: 'user-admin-1',
    hoTen: 'Phạm Hoàng Nam',
    email: 'admin@gmail.com',
    soDienThoai: '0909000111',
    diaChi: '01 Tràng Tiền, Hoàn Kiếm, Hà Nội',
    role: 'admin',
    biKhoa: false,
    ngayTao: '01/09/2026',
  },
]

export const INITIAL_ORDERS: BookingOrder[] = [
  {
    id: 'ord-1',
    maDon: 'TDL-261201',
    tourId: 'tour-1',
    tenTour: 'Khám phá Vịnh Hạ Long — Du thuyền 5 sao',
    diemDen: 'Quảng Ninh',
    ngayKhoiHanh: '20/12/2026',
    ngayDat: '12/12/2026',
    userId: 'user-member-1',
    khachHang: 'Nguyễn Minh Anh',
    soDienThoai: '0912345678',
    email: 'minhanh@example.com',
    diaChi: '124 Nguyễn Trãi, Thanh Xuân, Hà Nội',
    soKhach: 2,
    donGiaLucDat: 4250000,
    tongTien: 8500000,
    trangThai: 'cho_xac_nhan',
    ngayCapNhatGanNhat: '12/12/2026',
    ghiChu: 'Ưu tiên phòng cabin tầng trên gần boong tàu.',
    thanhToanList: [],
    lichSuTrangThai: [
      {
        id: 'hist-1-1',
        tuTrangThai: null,
        denTrangThai: 'cho_xac_nhan',
        nguoiDoi: 'Nguyễn Minh Anh (Khách hàng)',
        thoiGian: '12/12/2026',
        lyDo: 'Tạo đơn đặt tour mới',
      },
    ],
  },
  {
    id: 'ord-2',
    maDon: 'TDL-261202',
    tourId: 'tour-2',
    tenTour: 'Đà Nẵng — Bà Nà Hills — Phố cổ Hội An',
    diemDen: 'Đà Nẵng',
    ngayKhoiHanh: '22/12/2026',
    ngayDat: '10/12/2026',
    userId: 'user-member-1',
    khachHang: 'Nguyễn Minh Anh',
    soDienThoai: '0912345678',
    email: 'minhanh@example.com',
    diaChi: '124 Nguyễn Trãi, Thanh Xuân, Hà Nội',
    soKhach: 3,
    donGiaLucDat: 5490000,
    tongTien: 16470000,
    trangThai: 'da_dat_coc',
    ngayCapNhatGanNhat: '11/12/2026',
    ghiChu: 'Có 1 người ăn chay, sắp xếp suất ăn riêng.',
    thanhToanList: [
      {
        id: 'pay-1',
        loai: 'dat_coc',
        soTien: 5000000,
        ngayNhan: '11/12/2026',
        ghiChu: 'Chuyển khoản cọc đợt 1',
        nguoiGhi: 'Phạm Hoàng Nam',
      },
    ],
    lichSuTrangThai: [
      {
        id: 'hist-2-1',
        tuTrangThai: null,
        denTrangThai: 'cho_xac_nhan',
        nguoiDoi: 'Nguyễn Minh Anh (Khách hàng)',
        thoiGian: '10/12/2026',
        lyDo: 'Tạo đơn đặt tour mới',
      },
      {
        id: 'hist-2-2',
        tuTrangThai: 'cho_xac_nhan',
        denTrangThai: 'da_xac_nhan',
        nguoiDoi: 'Phạm Hoàng Nam (Admin)',
        thoiGian: '10/12/2026',
        lyDo: 'Đã gọi xác nhận lịch trình với khách',
      },
      {
        id: 'hist-2-3',
        tuTrangThai: 'da_xac_nhan',
        denTrangThai: 'da_dat_coc',
        nguoiDoi: 'Phạm Hoàng Nam (Admin)',
        thoiGian: '11/12/2026',
        lyDo: 'Đã nhận cọc 5.000.000 đ',
      },
    ],
  },
  {
    id: 'ord-3',
    maDon: 'TDL-261115',
    tourId: 'tour-5',
    tenTour: 'Đà Lạt mộng mơ — Săn mây Cầu Đất',
    diemDen: 'Lâm Đồng',
    ngayKhoiHanh: '20/11/2026',
    ngayDat: '05/11/2026',
    userId: 'user-member-1',
    khachHang: 'Nguyễn Minh Anh',
    soDienThoai: '0912345678',
    email: 'minhanh@example.com',
    diaChi: '124 Nguyễn Trãi, Thanh Xuân, Hà Nội',
    soKhach: 2,
    donGiaLucDat: 2890000,
    tongTien: 5780000,
    trangThai: 'da_di_tour',
    ngayCapNhatGanNhat: '23/11/2026',
    thanhToanList: [
      {
        id: 'pay-2',
        loai: 'dat_coc',
        soTien: 2000000,
        ngayNhan: '06/11/2026',
        ghiChu: 'Cọc giữ chỗ',
        nguoiGhi: 'Phạm Hoàng Nam',
      },
      {
        id: 'pay-3',
        loai: 'thanh_toan',
        soTien: 3780000,
        ngayNhan: '15/11/2026',
        ghiChu: 'Thanh toán phần còn lại',
        nguoiGhi: 'Phạm Hoàng Nam',
      },
    ],
    lichSuTrangThai: [
      {
        id: 'hist-3-1',
        tuTrangThai: null,
        denTrangThai: 'cho_xac_nhan',
        nguoiDoi: 'Nguyễn Minh Anh (Khách hàng)',
        thoiGian: '05/11/2026',
      },
      {
        id: 'hist-3-2',
        tuTrangThai: 'cho_xac_nhan',
        denTrangThai: 'da_xac_nhan',
        nguoiDoi: 'Phạm Hoàng Nam (Admin)',
        thoiGian: '05/11/2026',
      },
      {
        id: 'hist-3-3',
        tuTrangThai: 'da_xac_nhan',
        denTrangThai: 'da_dat_coc',
        nguoiDoi: 'Phạm Hoàng Nam (Admin)',
        thoiGian: '06/11/2026',
      },
      {
        id: 'hist-3-4',
        tuTrangThai: 'da_dat_coc',
        denTrangThai: 'da_thanh_toan',
        nguoiDoi: 'Phạm Hoàng Nam (Admin)',
        thoiGian: '15/11/2026',
      },
      {
        id: 'hist-3-5',
        tuTrangThai: 'da_thanh_toan',
        denTrangThai: 'da_di_tour',
        nguoiDoi: 'Phạm Hoàng Nam (Admin)',
        thoiGian: '23/11/2026',
        lyDo: 'Đoàn hoàn thành tour an toàn',
      },
    ],
  },
  {
    id: 'ord-4',
    maDon: 'TDL-261205',
    tourId: 'tour-3',
    tenTour: 'Đảo ngọc Phú Quốc — Cáp treo Hòn Thơm',
    diemDen: 'Phú Quốc',
    ngayKhoiHanh: '25/12/2026',
    ngayDat: '13/12/2026',
    userId: 'user-member-2',
    khachHang: 'Trần Quốc Bảo',
    soDienThoai: '0987654321',
    email: 'quocbao@example.com',
    diaChi: '45 Lê Lợi, Quận 1, TP. Hồ Chí Minh',
    soKhach: 4,
    donGiaLucDat: 6150000,
    tongTien: 24600000,
    trangThai: 'cho_xac_nhan',
    ngayCapNhatGanNhat: '13/12/2026',
    ghiChu: 'Gia đình có trẻ em, cần sắp xếp xe đón sân bay.',
    thanhToanList: [],
    lichSuTrangThai: [
      {
        id: 'hist-4-1',
        tuTrangThai: null,
        denTrangThai: 'cho_xac_nhan',
        nguoiDoi: 'Trần Quốc Bảo (Khách hàng)',
        thoiGian: '13/12/2026',
      },
    ],
  },
  {
    id: 'ord-5',
    maDon: 'TDL-261207',
    tourId: 'tour-1',
    tenTour: 'Khám phá Vịnh Hạ Long — Du thuyền 5 sao',
    diemDen: 'Quảng Ninh',
    ngayKhoiHanh: '27/12/2026',
    ngayDat: '14/12/2026',
    userId: 'user-member-2',
    khachHang: 'Trần Quốc Bảo',
    soDienThoai: '0987654321',
    email: 'quocbao@example.com',
    diaChi: '45 Lê Lợi, Quận 1, TP. Hồ Chí Minh',
    soKhach: 2,
    donGiaLucDat: 4250000,
    tongTien: 8500000,
    trangThai: 'da_thanh_toan',
    ngayCapNhatGanNhat: '14/12/2026',
    thanhToanList: [
      {
        id: 'pay-4',
        loai: 'thanh_toan',
        soTien: 8500000,
        ngayNhan: '14/12/2026',
        ghiChu: 'Thanh toán đủ khi đặt',
        nguoiGhi: 'Phạm Hoàng Nam',
      },
    ],
    lichSuTrangThai: [
      {
        id: 'hist-5-1',
        tuTrangThai: null,
        denTrangThai: 'cho_xac_nhan',
        nguoiDoi: 'Trần Quốc Bảo (Khách hàng)',
        thoiGian: '14/12/2026',
      },
      {
        id: 'hist-5-2',
        tuTrangThai: 'cho_xac_nhan',
        denTrangThai: 'da_xac_nhan',
        nguoiDoi: 'Phạm Hoàng Nam (Admin)',
        thoiGian: '14/12/2026',
      },
      {
        id: 'hist-5-3',
        tuTrangThai: 'da_xac_nhan',
        denTrangThai: 'da_thanh_toan',
        nguoiDoi: 'Phạm Hoàng Nam (Admin)',
        thoiGian: '14/12/2026',
        lyDo: 'Khách thanh toán đủ 100%',
      },
    ],
  },
  {
    id: 'ord-6',
    maDon: 'TDL-261128',
    tourId: 'tour-4',
    tenTour: 'Sapa — Đỉnh Fansipan — Bản Cát Cát',
    diemDen: 'Lào Cai',
    ngayKhoiHanh: '28/12/2026',
    ngayDat: '28/11/2026',
    userId: 'user-member-3',
    khachHang: 'Lê Thu Hà',
    soDienThoai: '0903456123',
    email: 'thuha@example.com',
    diaChi: '88 Trần Phú, Hải Châu, Đà Nẵng',
    soKhach: 2,
    donGiaLucDat: 3290000,
    tongTien: 6580000,
    trangThai: 'da_huy',
    ngayCapNhatGanNhat: '29/11/2026',
    thanhToanList: [],
    lichSuTrangThai: [
      {
        id: 'hist-6-1',
        tuTrangThai: null,
        denTrangThai: 'cho_xac_nhan',
        nguoiDoi: 'Lê Thu Hà (Khách hàng)',
        thoiGian: '28/11/2026',
      },
      {
        id: 'hist-6-2',
        tuTrangThai: 'cho_xac_nhan',
        denTrangThai: 'da_huy',
        nguoiDoi: 'Lê Thu Hà (Khách hàng)',
        thoiGian: '29/11/2026',
        lyDo: 'Khách thay đổi kế hoạch cá nhân',
      },
    ],
  },
]

export const MONTHLY_REVENUE_MOCK = [
  { month: 'T1', amount: 38500000 },
  { month: 'T2', amount: 52000000 },
  { month: 'T3', amount: 44000000 },
  { month: 'T4', amount: 68500000 },
  { month: 'T5', amount: 57200000 },
  { month: 'T6', amount: 81400000 },
]
