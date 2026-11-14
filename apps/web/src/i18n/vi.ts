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
};
