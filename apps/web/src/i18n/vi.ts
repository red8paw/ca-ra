import type { en } from "./en";

export const vi: typeof en = {
  language: { label: "Ngôn ngữ" },
  auth: {
    title: "Đăng nhập để hát",
    signIn: "Đăng nhập bằng Google",
    signInError: "Không thể đăng nhập.",
    signOut: "Đăng xuất",
    signOutError: "Không thể đăng xuất. Hãy thử lại.",
    loadError: "Không thể kiểm tra phiên đăng nhập.",
  },
  search: {
    label: "Tìm bài hát",
    placeholder: "Tên bài hoặc ca sĩ",
    results: "Bài hát",
    noResults: "Không có bài nào khớp với “{{query}}”.",
    request: "Yêu cầu bài này",
  },
  songs: {
    loading: "Đang tải bài hát…",
    loadError: "Không tải được danh sách bài hát.",
  },
  player: {
    loading: "Đang tải bài hát…",
    loadError: "Không tải được bài hát này.",
    lyrics: "Lời bài hát",
    sound: "Âm thanh",
    sounds: { instrumental: "Nhạc beat", original: "Bản gốc", vocals: "Chỉ giọng hát" },
  },
  admin: {
    link: "Quản trị",
    adminsOnly: "Chỉ dành cho quản trị viên.",
    nav: "Trang quản trị",
    songInfo: {
      title: "Tên bài",
      artist: "Ca sĩ",
      language: "Ngôn ngữ",
      languages: { en: "Tiếng Anh", vi: "Tiếng Việt" },
    },
    requests: {
      title: "Yêu cầu",
      loading: "Đang tải yêu cầu…",
      loadError: "Không tải được yêu cầu.",
      empty: "Không có yêu cầu nào.",
      video: "Video YouTube {{id}}",
      count_one: "{{count}} yêu cầu",
      count_other: "{{count}} yêu cầu",
      lastRequested: "lần cuối {{date, datetime}}",
      approve: "Duyệt",
      approveVideo: "Duyệt {{id}}",
      create: "Tạo bài hát",
      approveError: "Không duyệt được. Thử lại.",
      invalid: "Tên bài và ca sĩ không được để trống.",
      conflict: "Video này đã có bài hát.",
    },
  },
};
