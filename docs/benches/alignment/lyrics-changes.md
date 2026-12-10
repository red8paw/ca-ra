# Lyrics changes made by Claude

Every change song-library's `lyrics` step (`lyrics_loop.py`) made to the version it started from, by kind: the data
for code rules that could make the same changes later, without Claude. Made by `python lyrics_changes.py` from each
song's `lyrics.json`; don't edit by hand. Versions are cleaned before Claude sees them (backing vocals in brackets
dropped), so those changes are not here.

Kinds: `line breaks` (the same words, other lines), `words changed`, `repeat added` / `removed` (a line that is
also elsewhere), `sound added` / `removed` ("Oh", "Hoh"), `line added` / `removed`, `line moved`. "at" is the line
number in the new lyrics.

## Count (45 songs)

| Kind | Songs | Changes |
| --- | --- | --- |
| line added | 9 | 143 |
| line removed | 6 | 102 |
| repeat added | 5 | 62 |
| words changed | 21 | 49 |
| line breaks | 8 | 23 |
| line moved | 1 | 21 |
| repeat removed | 4 | 11 |
| sound removed | 5 | 7 |
| sound added | 1 | 4 |

## Alignment before and after

verify's status and its lines to check; "clean": the share of lines like what is heard (no lyrics-check report). Right lyrics can score lower: an added intro or repeat is harder to time, and a lead line the separation put in the backing is not heard (Lạc Trôi). The ear decides.

| Song | Before | After |
| --- | --- | --- |
| Em Dạo Này (BGA471804541) | ok, 0 to check, 100% clean, 32 lines | ok, 0 to check, 100% clean, 32 lines |
| Khóc (DGA052072405) | check, 2 to check, 96% clean, 77 lines | check, 2 to check, 96% clean, 77 lines |
| Nơi Này Có Anh (FR10S1774874) | check, 7 to check, 98% clean, 53 lines | check, 7 to check, 98% clean, 53 lines |
| Anh Ơi Ở Lại (FR59R1907567) | ok, 0 to check, 92% clean, 39 lines | ok, 0 to check, 100% clean, 35 lines |
| Em Của Ngày Hôm Qua (FR6V82609910) | check, 6 to check, 84% clean, 55 lines | check, 21 to check, 82% clean, 74 lines |
| Lạc Trôi (FRX201661143) | check, 14 to check, 82% clean, 50 lines | check, 20 to check, 74% clean, 58 lines |
| Nơi Tình Yêu Bắt Đầu (FRX202164819) | ok, 0 to check, 100% clean, 24 lines | ok, 0 to check, 100% clean, 24 lines |
| Đếm Ngày Xa Em (FRX282087971) | check, 2 to check, 99% clean, 71 lines | check, 2 to check, 97% clean, 74 lines |
| Tôi Không Tin (FRX282577880) | check, 3 to check, 100% clean, 56 lines | check, 3 to check, 100% clean, 56 lines |
| Em Không Quay Về (FRX452103431) | check, 8 to check, 99% clean, 70 lines | check, 8 to check, 99% clean, 70 lines |
| Hoa Hải Đường (FRX762098796) | check, 3 to check, 93% clean, 61 lines | check, 1 to check, 97% clean, 59 lines |
| Xe Đạp (HKA411800155) | check, 4 to check, 91% clean, 43 lines | check, 4 to check, 91% clean, 43 lines |
| Hơn Cả Yêu (HKK972213796) | ok, 0 to check, 100% clean, 47 lines | check, 3 to check, 100% clean, 52 lines |
| Cơn Mơ Băng Giá (QM48F1556305) | ok, 0 to check, 100% clean, 36 lines | ok, 0 to check, 100% clean, 41 lines |
| Bùa Yêu (QM7281803558) | check, 16 to check, 96% clean, 54 lines | check, 17 to check, 96% clean, 56 lines |
| Nơi Tình Yêu Bắt Đầu (QM7281994556) | check, 1 to check, 95% clean, 37 lines | check, 1 to check, 95% clean, 38 lines |
| Em Gái Mưa (QMFME2228983) | check, 1 to check, 100% clean, 56 lines | check, 1 to check, 100% clean, 56 lines |
| Chiec Khan Gio Am (QZCE61823934) | check, 3 to check, 93% clean, 46 lines | ok, 0 to check, 100% clean, 44 lines |
| Vì Em Quá Yêu Anh (TCABS1319195) | check, 1 to check, 100% clean, 49 lines | ok, 0 to check, 100% clean, 48 lines |
| Chuyện Như Chưa Bắt Đầu (TCABS1324289) | check, 1 to check, 98% clean, 46 lines | ok, 0 to check, 100% clean, 45 lines |
| Phép Màu - Đàn Cá Gỗ Original Soundtrack (TCAJH2591780) | check, 2 to check, 100% clean, 38 lines | check, 2 to check, 100% clean, 38 lines |
| Qua Cơn Mê (USJ3V1129006) | ok, 0 to check, 94% clean, 62 lines | check, 1 to check, 97% clean, 65 lines |
| Tình Thôi Xót Xa (USJ3V1230176) | ok, 0 to check, 21% clean, 29 lines | ok, 0 to check, 21% clean, 29 lines |
| Mắt Nai Cha Cha Cha (VNA0F1798413) | check, 1 to check, 100% clean, 73 lines | ok, 0 to check, 100% clean, 72 lines |
| Diễm Xưa (VNA0F2106402) | ok, 0 to check, 89% clean, 28 lines | ok, 0 to check, 100% clean, 32 lines |
| Trống Vắng (VNA0F2408499) | check, 2 to check, 37% clean, 19 lines | check, 3 to check, 88% clean, 40 lines |
| Dấu Mưa (VNA0M1800501) | ok, 0 to check, 98% clean, 48 lines | ok, 0 to check, 100% clean, 48 lines |
| Suýt Nữa Thì... (VNA0M1811249) | ok, 0 to check, 100% clean, 32 lines | ok, 0 to check, 100% clean, 32 lines |
| Hết Thương Cạn Nhớ (VNA0M1906212) | check, 1 to check, 98% clean, 40 lines | check, 1 to check, 98% clean, 40 lines |
| Nàng Thơ (VNA0M1908145) | check, 1 to check, 97% clean, 39 lines | check, 1 to check, 97% clean, 39 lines |
| Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883) | check, 40 to check, 0% clean, 49 lines | check, 1 to check, 98% clean, 42 lines |
| Cơn Mưa Tình Yêu (VNA0M1925362) | ok, 0 to check, 100% clean, 55 lines | ok, 0 to check, 100% clean, 55 lines |
| Đừng Làm Trái Tim Anh Đau (VNA0M1936465) | check, 14 to check, 94% clean, 78 lines | check, 14 to check, 94% clean, 78 lines |
| Có Chàng Trai Viết Lên Cây (Original) (VNA0M1940250) | ok, 0 to check, 98% clean, 47 lines | ok, 0 to check, 98% clean, 47 lines |
| Để Mị Nói Cho Mà Nghe (VNA0R1900087) | check, 5 to check, 90% clean, 52 lines | check, 1 to check, 98% clean, 54 lines |
| Yêu Lại Từ Đầu (VNA0R1900164) | check, 12 to check, 79% clean, 39 lines | check, 12 to check, 79% clean, 39 lines |
| Giấc Mơ Trưa (VNA0R2001023) | check, 49 to check, 0% clean, 49 lines | check, 49 to check, 0% clean, 49 lines |
| Anh Là Ngoại Lệ Của Em (VNA112300858) | ok, 0 to check, 98% clean, 41 lines | ok, 0 to check, 98% clean, 41 lines |
| Hoang Mang (VNA2C2200211) | check, 3 to check, 97% clean, 58 lines | check, 2 to check, 98% clean, 57 lines |
| Anh Nhớ Em (VNR011023844) | check, 2 to check, 95% clean, 43 lines | ok, 0 to check, 95% clean, 41 lines |
| Lâu Đài Tình Ái (VNR011038646) | ok, 0 to check, -31% clean, 26 lines | ok, 0 to check, 94% clean, 54 lines |
| Nếu Như Anh Đến (VNR011038772) | check, 16 to check, 2% clean, 46 lines | ok, 0 to check, 100% clean, 73 lines |
| Khi Người Lớn Cô Đơn (VNR011051542) | check, 2 to check, 96% clean, 51 lines | check, 2 to check, 96% clean, 51 lines |
| Thật Bất Ngờ (VNR011080863) | check, 2 to check, 99% clean, 68 lines | check, 2 to check, 99% clean, 79 lines |
| **All 44 songs** | 14 ok, 224 to check, 83% clean on average | 18 ok, 181 to check, 93% clean on average |

## Words changed most

- em → anh: 8
- anh → em: 4
- dừng → ngừng: 3
- này → và: 3
- dâng → giăng: 3
- - → anh: 2
- anh → -: 2
- cánh hoa rụng rời → -: 2
- trong → cho: 2
- nhỡ mai → nhớ mãi: 2

## line added

- Em Của Ngày Hôm Qua (FR6V82609910), line 31: Tạm biệt em
- Lạc Trôi (FRX201661143), line 1: Ah-ah-ah-a-a-á-ah-ạ
- Lạc Trôi (FRX201661143), line 2: A-a-à-ah-à-a-a-á-ah-ạ
- Lạc Trôi (FRX201661143), line 51: Yeah ah-ah-á-á-a-a-ạ-á-a-ạ
- Lạc Trôi (FRX201661143), line 52: Ah-á-ah-áh-á-a-à-a-à
- Hơn Cả Yêu (HKK972213796), line 5: Em-hay-hỏi
- Hơn Cả Yêu (HKK972213796), line 6: Em-m-m
- Hơn Cả Yêu (HKK972213796), line 7: Em-hay-hỏi
- Nơi Tình Yêu Bắt Đầu (QM7281994556), line 37: Anh đã yêu em
- Chiec Khan Gio Am (QZCE61823934), line 39: Chẳng hề cô đơn
- Chiec Khan Gio Am (QZCE61823934), line 40: Vững tin
- Trống Vắng (VNA0F2408499), line 15: Trống vắng chiều nay dâng trong lòng em
- Trống Vắng (VNA0F2408499), line 16: Tình em còn đây còn trong nồng say
- Trống Vắng (VNA0F2408499), line 17: Và em ngồi đây chờ ai, đợi ai?
- Trống Vắng (VNA0F2408499), line 20: Rồi khi anh đến dịu êm trong cuộc đời
- Trống Vắng (VNA0F2408499), line 22: Giờ đây sao trống vắng nhớ anh em buồn
- Trống Vắng (VNA0F2408499), line 26: Những lúc gặp nhau anh đâu nào có biết
- Trống Vắng (VNA0F2408499), line 29: Thà rằng anh nói tiếng chia tay
- Trống Vắng (VNA0F2408499), line 30: Thà đừng biết đến để em không buồn đau
- Trống Vắng (VNA0F2408499), line 32: Trống vắng chiều nay dâng trong lòng em
- Trống Vắng (VNA0F2408499), line 33: Tình em còn đây còn trong nồng say
- Trống Vắng (VNA0F2408499), line 34: Và em ngồi đây chờ ai, đợi ai?
- Trống Vắng (VNA0F2408499), line 37: Rồi khi anh đến dịu êm trong cuộc đời
- Trống Vắng (VNA0F2408499), line 40: Rồi khi anh đến
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Mùa xuân có em như chưa bắt đầu
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 2: Và cơn gió như khẽ mơn man lay từng nhành hoa rơi
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 3: Em đã bước tới như em đã từng
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 4: Chạy trốn với anh trên cánh đồng xanh
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 5: Khúc nhạc hòa cùng nắng chiều dịu dàng để mình gần lại mãi
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 6: Nói lời thì thầm những điều thật thà đã giữ trong tim mình
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 7: Những chặng đường dài ngỡ mình mệt nhoài đã một lần gục ngã
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 8: Tháng tư có em ở đây nhìn tôi mỉm cười
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 9: Những cánh hoa phai tàn thật nhanh
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 10: Em có bay xa, em có đi xa mãi?
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 11: Tháng tư đôi khi thật mong manh
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 12: Để mình nói ra những câu chân thật
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 13: Giá như tôi một lần tin em
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 14: Cô gái tôi thương nay hóa theo mây gió
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 15: Để lại tháng tư ở đó
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 16: Mùa xuân mất em như đã bắt đầu
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 17: Và cơn gió như khẽ vô tình lay từng nhành hoa rơi
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 18: Em vội xa khuất theo tia nắng chiều
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 19: Để lại dấu chân giữa cánh đồng xanh
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 20: Khúc nhạc thầm lặng giữa chiều muộn màng để mình gần lại mãi
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 21: Nói lời thì thầm những điều thật thà đã giữ trong tim mình
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 22: Những chặng đường dài ngỡ mình mệt nhoài đã một lần gục ngã
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 23: Tháng tư, ánh sao phía xa bỗng nhiên dần tàn
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 24: Những cánh hoa phai tàn thật nhanh
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 25: Em có bay xa, em có đi xa mãi
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 26: Tháng tư đôi khi thật mong manh
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 27: Để mình nói ra những câu chân thật
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 28: Giá như tôi một lần tin em
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 29: Cô gái tôi thương nay hóa theo mây gió
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 30: Để lại tháng tư ở đó
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 31: Và tôi sẽ sống như những gì em thầm mơ
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 32: Và tôi sẽ bước tiếp trên con đường mình đã chọn
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 33: Và khi tôi chết sẽ mỉm cười khi gặp em
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 34: Khẽ chào cô gái tháng tư của tôi
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 35: Những kỉ niệm phai tàn thật nhanh
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 36: Em đã bay xa, em đã đi xa mãi
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 37: Tháng tư đôi khi thật mong manh
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 38: Để mình nói ra...
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 39: Giá như tôi một lần tin em
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 40: Cô gái tôi thương nay hóa theo mây gió
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 41: Để lại tháng tư xa mãi
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 42: Để lại tháng tư mình anh
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 18: Để Mị...
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 20: Mị...
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 23: Nói
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 24: Party
- Nếu Như Anh Đến (VNR011038772), line 1: Làn tóc rối bờ môi khô
- Nếu Như Anh Đến (VNR011038772), line 2: Hàng mi buông mắt đen thật buồn
- Nếu Như Anh Đến (VNR011038772), line 3: Ngày qua ngày
- Nếu Như Anh Đến (VNR011038772), line 4: Đợi mong gì
- Nếu Như Anh Đến (VNR011038772), line 5: Cần nhiều lắm những yêu thương ngọt ngào
- Nếu Như Anh Đến (VNR011038772), line 6: Trái tim em thôi lặng thầm
- Nếu Như Anh Đến (VNR011038772), line 7: Có ai
- Nếu Như Anh Đến (VNR011038772), line 8: Cầm tay em gọi tên em
- Nếu Như Anh Đến (VNR011038772), line 9: Và yêu em những khi giận hờn
- Nếu Như Anh Đến (VNR011038772), line 10: Để đêm về từng hơi thở
- Nếu Như Anh Đến (VNR011038772), line 11: Còn nồng ấm chiếc hôn ta nồng nàn
- Nếu Như Anh Đến (VNR011038772), line 12: Nói cho nhau những hẹn thề
- Nếu Như Anh Đến (VNR011038772), line 13: Có ai
- Nếu Như Anh Đến (VNR011038772), line 14: Nếu như ngày anh bước đến
- Nếu Như Anh Đến (VNR011038772), line 15: Vì anh đã yêu thương em
- Nếu Như Anh Đến (VNR011038772), line 16: Hãy nói với em chân tình
- Nếu Như Anh Đến (VNR011038772), line 17: Trái tim đừng làm em bối rối
- Nếu Như Anh Đến (VNR011038772), line 18: Biết đâu khi ngày mai thức dậy
- Nếu Như Anh Đến (VNR011038772), line 19: Yêu thương kia mong manh tựa cơn gió
- Nếu Như Anh Đến (VNR011038772), line 20: Bay qua
- Nếu Như Anh Đến (VNR011038772), line 21: Làn tóc rối bờ môi khô
- Nếu Như Anh Đến (VNR011038772), line 22: Hàng mi buông mắt đen thật buồn
- Nếu Như Anh Đến (VNR011038772), line 23: Ngày qua ngày
- Nếu Như Anh Đến (VNR011038772), line 24: Đợi mong gì
- Nếu Như Anh Đến (VNR011038772), line 25: Cần nhiều lắm những yêu thương ngọt ngào
- Nếu Như Anh Đến (VNR011038772), line 26: Trái tim em thôi lặng thầm
- Nếu Như Anh Đến (VNR011038772), line 27: Có ai
- Nếu Như Anh Đến (VNR011038772), line 28: Cầm tay em gọi tên em
- Nếu Như Anh Đến (VNR011038772), line 29: Và yêu em những khi giận hờn
- Nếu Như Anh Đến (VNR011038772), line 30: Để đêm về từng hơi thở
- Nếu Như Anh Đến (VNR011038772), line 31: Còn nồng ấm chiếc hôn ta nồng nàn
- Nếu Như Anh Đến (VNR011038772), line 32: Nói cho nhau những hẹn thề
- Nếu Như Anh Đến (VNR011038772), line 33: Có ai
- Nếu Như Anh Đến (VNR011038772), line 34: Nếu như ngày anh bước đến
- Nếu Như Anh Đến (VNR011038772), line 35: Vì anh đã yêu thương em
- Nếu Như Anh Đến (VNR011038772), line 36: Hãy nói với em chân tình
- Nếu Như Anh Đến (VNR011038772), line 37: Trái tim đừng làm em bối rối
- Nếu Như Anh Đến (VNR011038772), line 38: Biết đâu khi ngày mai thức dậy
- Nếu Như Anh Đến (VNR011038772), line 39: Yêu thương kia mong manh tựa cơn gió
- Nếu Như Anh Đến (VNR011038772), line 40: Bay qua
- Nếu Như Anh Đến (VNR011038772), line 41: Này người yêu
- Nếu Như Anh Đến (VNR011038772), line 42: Lần đầu tiên yêu anh
- Nếu Như Anh Đến (VNR011038772), line 43: Lòng nhiều lo lắng
- Nếu Như Anh Đến (VNR011038772), line 44: Vì tình yêu là niềm tin với em
- Nếu Như Anh Đến (VNR011038772), line 45: Người dấu yêu
- Nếu Như Anh Đến (VNR011038772), line 46: Nếu như ngày anh bước đến
- Nếu Như Anh Đến (VNR011038772), line 47: Vì anh đã yêu thương em
- Nếu Như Anh Đến (VNR011038772), line 48: Hãy nói với em chân tình
- Nếu Như Anh Đến (VNR011038772), line 49: Trái tim đừng làm em bối rối
- Nếu Như Anh Đến (VNR011038772), line 50: Biết đâu khi ngày mai thức dậy
- Nếu Như Anh Đến (VNR011038772), line 51: Yêu thương kia mong manh tựa cơn gió
- Nếu Như Anh Đến (VNR011038772), line 52: Bay qua
- Nếu Như Anh Đến (VNR011038772), line 53: Nếu như ngày anh bước đến
- Nếu Như Anh Đến (VNR011038772), line 54: Vì anh đã yêu thương em
- Nếu Như Anh Đến (VNR011038772), line 55: Hãy nói với em chân tình
- Nếu Như Anh Đến (VNR011038772), line 56: Trái tim đừng làm em bối rối
- Nếu Như Anh Đến (VNR011038772), line 57: Biết đâu khi ngày mai thức dậy
- Nếu Như Anh Đến (VNR011038772), line 58: Yêu thương kia mong manh tựa cơn gió
- Nếu Như Anh Đến (VNR011038772), line 59: Bay qua
- Nếu Như Anh Đến (VNR011038772), line 60: Nếu như ngày anh bước đến
- Nếu Như Anh Đến (VNR011038772), line 61: Vì anh đã yêu thương em
- Nếu Như Anh Đến (VNR011038772), line 62: Hãy nói với em chân tình
- Nếu Như Anh Đến (VNR011038772), line 63: Trái tim đừng làm em bối rối
- Nếu Như Anh Đến (VNR011038772), line 64: Biết đâu khi ngày mai thức dậy
- Nếu Như Anh Đến (VNR011038772), line 65: Yêu thương kia mong manh tựa cơn gió
- Nếu Như Anh Đến (VNR011038772), line 66: Bay qua
- Nếu Như Anh Đến (VNR011038772), line 67: Nếu như ngày anh bước đến
- Nếu Như Anh Đến (VNR011038772), line 68: Vì anh đã yêu thương em
- Nếu Như Anh Đến (VNR011038772), line 69: Hãy nói với em chân tình
- Nếu Như Anh Đến (VNR011038772), line 70: Trái tim đừng làm em bối rối
- Nếu Như Anh Đến (VNR011038772), line 71: Biết đâu khi ngày mai thức dậy
- Nếu Như Anh Đến (VNR011038772), line 72: Yêu thương kia mong manh tựa cơn gió
- Nếu Như Anh Đến (VNR011038772), line 73: Bay qua

## line breaks

- Anh Ơi Ở Lại (FR59R1907567), line 15: Thật nhiều đớn đau / Mà người lo lắng đâu rồi / Thật nhiều đớn đau mà người lo lắng đâu rồi
- Anh Ơi Ở Lại (FR59R1907567), line 34: Vì chuyện lứa đôi đâu ai hiểu được / Vào một chiều tan vỡ / Vì chuyện lứa đôi đâu ai hiểu được vào một chiều tan vỡ
- Em Của Ngày Hôm Qua (FR6V82609910), line 35: Tìm lại thời gian của riêng đôi ta, nhưng sao trong anh đã quá tuyệt vọng? / Tìm lại thời gian của riêng đôi ta / Nhưng sao trong anh đã quá tuyệt vọng?
- Em Của Ngày Hôm Qua (FR6V82609910), line 38: Đừng nhìn anh nữa, đôi mắt ngày xưa giờ ở đâu, em còn là em? / Đừng nhìn anh nữa, đôi mắt ngày xưa / Giờ ở đâu, em còn là em?
- Em Của Ngày Hôm Qua (FR6V82609910), line 41: Tình yêu trong em giờ toàn giả dối, anh không muốn vùi mình trong mơ / Tình yêu trong em giờ toàn giả dối / Anh không muốn vùi mình trong mơ
- Em Của Ngày Hôm Qua (FR6V82609910), line 44: Đừng vội vàng, em hãy là em của ngày hôm qua, ooh-ooh-ooh-ooh / Xin hãy là em của ngày hôm qua, ooh-ooh-ooh-ooh / Đừng bỏ mặc anh một mình nơi đây, ooh-ooh-ooh-ooh / Dừng lại và xoá nhẹ đi kí ức, ooh-ooh-ooh-ooh / Đừng vội vàng, em hãy là em của ngày hôm qua / Ooh ooh ooh ooh / Xin hãy là em của ngày hôm qua / Ooh ooh ooh ooh / Đừng bỏ mặc anh một mình nơi đây / Ooh ooh ooh ooh / Dừng lại và xoá nhẹ đi kí ức / Ooh ooh ooh ooh
- Em Của Ngày Hôm Qua (FR6V82609910), line 57: Người cứ vội vàng, người cứ vội vàng , eh-eh-eh / Người bước xa rồi, và người đã bước xa rồi / Người cứ vội vàng / Người cứ vội vàng, eh-eh-eh / Người bước xa rồi / Và người đã bước xa rồi
- Em Của Ngày Hôm Qua (FR6V82609910), line 62: Đừng vội vàng, em hãy là em của ngày hôm qua, ooh-ooh-ooh-ooh / Xin hãy là em của ngày hôm qua, ooh-ooh-ooh-ooh / Đừng bỏ mặc anh một mình nơi đây, ooh-ooh-ooh-ooh / Dừng lại và xoá nhẹ đi kí ức, ooh-ooh-ooh-ooh / Đừng vội vàng, em hãy là em của ngày hôm qua Yeah, yeah / Đừng vội vàng, em hãy là em của ngày hôm qua / Ooh ooh ooh ooh / Xin hãy là em của ngày hôm qua / Ooh ooh ooh ooh / Đừng bỏ mặc anh một mình nơi đây / Ooh ooh ooh ooh / Dừng lại và xoá nhẹ đi kí ức / Ooh ooh ooh ooh / Đừng vội vàng, em hãy là em của ngày hôm qua / Yeah, yeah
- Lạc Trôi (FRX201661143), line 10: Oh tiếng khóc cuốn theo làn gió bay / Oh / Tiếng khóc cuốn theo làn gió bay
- Lạc Trôi (FRX201661143), line 24: Tiếng đàn ai thêm sầu tương tư lặng mình trong chiều hoàng hôn tan vào lời ca / Tiếng đàn ai thêm sầu tương tư lặng mình trong chiều hoàng hôn / Tan vào lời ca
- Đếm Ngày Xa Em (FRX282087971), line 7: Vì em mang niềm vui tới nơi anh như người may mắn nhất trên đời / Vì em mang niềm vui tới nơi anh / Như người may mắn nhất trên đời
- Đếm Ngày Xa Em (FRX282087971), line 13: Sớm dậy lại bơ vơ còn xa em lại nhớ uh oh / Sớm dậy lại bơ vơ / Còn xa em lại nhớ uh oh
- Đếm Ngày Xa Em (FRX282087971), line 61: Sớm dậy lại bơ vơ còn xa em lại nhớ hoh / Sớm dậy lại bơ vơ / Còn xa em lại nhớ hoh
- Hơn Cả Yêu (HKK972213796), line 27: Anh vẫn còn nhớ lần đầu tiên ta gặp nhau / Anh vẫn còn nhớ / Lần đầu tiên ta gặp nhau
- Hơn Cả Yêu (HKK972213796), line 31: Anh không còn mơ gặp và yêu ai được nữa / Anh không còn mơ / Gặp và yêu ai được nữa
- Cơn Mơ Băng Giá (QM48F1556305), line 17: Mưa sẽ thôi rơi, con đường xưa cũng êm đềm / Mưa sẽ thôi rơi / Con đường xưa cũng êm đềm
- Cơn Mơ Băng Giá (QM48F1556305), line 31: Mưa sẽ thôi rơi, con đường xưa cũng êm đềm / Mưa sẽ thôi rơi / Con đường xưa cũng êm đềm
- Cơn Mơ Băng Giá (QM48F1556305), line 40: Mưa sẽ thôi rơi, con đường xưa cũng êm đềm / Mưa sẽ thôi rơi / Con đường xưa cũng êm đềm
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 27: Hoa ban trắng trên nương chớm nở đẹp như tâm hồn em còn ngây thơ / Hoa ban trắng trên nương chớm nở / Đẹp như tâm hồn em còn ngây thơ
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 34: Không đi làm sao biết ngoài kia một mai là sương hay nắng toả / Không đi làm sao biết ngoài kia / Một mai là sương hay nắng toả
- Thật Bất Ngờ (VNR011080863), line 23: Trên bản tin có lẽ anh hơi ngây ngô khi chia tay tôi tôi không có lỗi / Và màn hình ti vi đêm ngày trồng trọt vào trong trí óc / Về một thế giới như mơ như thơ như ly kem bơ ôi thật bất ngờ / Trên bản tin có lẽ anh hơi ngây ngô khi chia tay tôi / Tôi không có lỗi / Và màn hình ti vi / Đêm ngày trồng trọt vào trong trí óc / Về một thế giới như mơ như thơ như ly kem bơ / Ôi thật bất ngờ
- Thật Bất Ngờ (VNR011080863), line 51: Trên bản tin có lẽ anh hơi ngây ngô khi chia tay tôi tôi hổng có lỗi / Và màn hình ti vi đêm ngày trồng trọt vào trong trí óc / Về một thế giới như mơ như thơ như ly kem bơ ôi thật bất ngờ / Trên bản tin có lẽ anh hơi ngây ngô khi chia tay tôi / Tôi hổng có lỗi / Và màn hình ti vi / Đêm ngày trồng trọt vào trong trí óc / Về một thế giới như mơ như thơ như ly kem bơ / Ôi thật bất ngờ
- Thật Bất Ngờ (VNR011080863), line 70: Trên bản tin có lẽ anh hơi ngây ngô khi chia tay tôi tôi không có lỗi / Và màn hình ti vi đêm ngày trồng trọt vào trong trí óc / Về một thế giới như mơ như thơ như ly kem bơ ôi thật bất ngờ / Một thế giới như mơ như thơ như ly kem bơ ôi thật bất ngờ / Một thế giới như mơ như thơ như ly kem bơ ôi thật bất ngờ ha / Trên bản tin có lẽ anh hơi ngây ngô khi chia tay tôi / Tôi không có lỗi / Và màn hình ti vi / Đêm ngày trồng trọt vào trong trí óc / Về một thế giới như mơ như thơ như ly kem bơ / Ôi thật bất ngờ / Một thế giới như mơ như thơ như ly kem bơ / Ôi thật bất ngờ / Một thế giới như mơ như thơ như ly kem bơ / Ôi thật bất ngờ ha

## line moved

- Lâu Đài Tình Ái (VNR011038646), line 1: Anh sẽ vì em làm thơ tình ái.
- Lâu Đài Tình Ái (VNR011038646), line 2: Anh sẽ gom mây kết hình lâu đài.
- Lâu Đài Tình Ái (VNR011038646), line 3: Đợi chờ một đêm trăng nào tới,
- Lâu Đài Tình Ái (VNR011038646), line 4: Đợi chiều vàng hôn lên làn tóc,
- Lâu Đài Tình Ái (VNR011038646), line 5: Đợi một lần không gian đổi mới,
- Lâu Đài Tình Ái (VNR011038646), line 22: Anh sẽ gom mây kết hình lâu đài.
- Lâu Đài Tình Ái (VNR011038646), line 22: Anh sẽ vì em làm thơ tình ái.
- Lâu Đài Tình Ái (VNR011038646), line 43: Cho nên cho dù nghìn năm qua,
- Lâu Đài Tình Ái (VNR011038646), line 44: Chắc không có trên trần gian,
- Lâu Đài Tình Ái (VNR011038646), line 44: Chắp đôi cánh nhung thiên thần.
- Lâu Đài Tình Ái (VNR011038646), line 44: Còn vấn vương đôi hồn hoa.
- Lâu Đài Tình Ái (VNR011038646), line 44: Em ơi lâu đài tình ái đó
- Lâu Đài Tình Ái (VNR011038646), line 44: Hoàng hậu về cao sang quyền quý,
- Lâu Đài Tình Ái (VNR011038646), line 44: Khai lễ đăng quan vũ trụ chong đèn.
- Lâu Đài Tình Ái (VNR011038646), line 45: Sáng trong ánh tinh cầu xa
- Lâu Đài Tình Ái (VNR011038646), line 45: Tinh tú trời cao thành vương miện sáng.
- Lâu Đài Tình Ái (VNR011038646), line 45: Và lâu đài mang tên Tình Ái
- Lâu Đài Tình Ái (VNR011038646), line 55: Đẹp nụ cười quân vương vừa ý,
- Lâu Đài Tình Ái (VNR011038646), line 55: Đợi chiều vàng hôn lên làn tóc,
- Lâu Đài Tình Ái (VNR011038646), line 55: Đợi chờ một đêm trăng nào tới,
- Lâu Đài Tình Ái (VNR011038646), line 55: Đợi một lần không gian đổi mới,

## line removed

- Hoa Hải Đường (FRX762098796), line 41: thương)
- Vì Em Quá Yêu Anh (TCABS1319195), line 44: Hoh ouh
- Trống Vắng (VNA0F2408499), line 15: Trống vắng chiều nay dâng trong lòng anh
- Trống Vắng (VNA0F2408499), line 15: Tình anh còn đây, còn trong nồng say
- Trống Vắng (VNA0F2408499), line 15: Và anh ngồi đây, chờ ai, đợi ai?
- Trống Vắng (VNA0F2408499), line 15: Tình anh còn đây, còn trong nồng say
- Trống Vắng (VNA0F2408499), line 15: Và anh ngồi đây, chờ ai, đợi ai? Whoa
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Blossoming flowers red and blue
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: They do not radiate the way you do
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: You sing your song and birds sing along
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: On the green, green grass of home
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Because of you
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: I love the spring more than anything
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: But flowers stay
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: You fade away with the summer wind
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: It lingers there
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Touches your hair then drifts us apart
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: The summer wind carries my heart
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Like a swallow bird you fly
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Fly to the sky the sun in your eyes
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Summer air beneath your wings
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Leave me behind in the spring
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Don't forget what we once had
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Don't be so sad one day you will learn
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: That spring always returns
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Blossoming flowers red and blue
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: They do not radiate the way you do
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: You sing your song and birds sing along
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: On the green, green grass of home
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Because of you
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: I love the spring more than anything
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: But flowers stay
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: You fade away with the summer wind
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: It lingers there
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Touches your hair then drifts us apart
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: The summer wind carries my heart
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Like a swallow bird you fly
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Fly to the sky the sun in your eyes
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Summer air beneath your wings
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Leave me behind in the spring
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Don't forget what we once had
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Don't be so sad one day you will learn
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: That spring always returns
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: And I will wait
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: 'til the day that I die
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: So l can once again see you smile
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: To see the bright yellow sky in your eyes
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: And never say goodbye
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Like a swallow bird you fly
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Fly to the sky the sun in your eyes
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Summer air beneath your wings
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Leave me behind
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Don't forget what we once had
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: Don't be so sad one day you will learn
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: That spring always returns
- Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883), line 1: And l'll always return
- Lâu Đài Tình Ái (VNR011038646), line 46: Đ.K.: Em ơi lâu đài tình ái đó
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày nắng vàng rất hồn nhiên
- Nếu Như Anh Đến (VNR011038772), line 1: Có bóng em bên anh thật hiền
- Nếu Như Anh Đến (VNR011038772), line 1: Một ngày bình yên hmm
- Nếu Như Anh Đến (VNR011038772), line 1: Mình bước vào giữa trời xanh
- Nếu Như Anh Đến (VNR011038772), line 1: Tiếng trái tim đôi ta đập thật nhanh
- Nếu Như Anh Đến (VNR011038772), line 1: Thì thầm lời yêu thương
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày tình về chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh ngày mình chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng gọi tình lên ngôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh nồng nàn đôi môi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh chiều vàng thu rơi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng mình chỉ cần nhau thôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh nồng nàn đôi môi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Về nghe mùi tóc của đêm
- Nếu Như Anh Đến (VNR011038772), line 1: Thấy chút hương đôi môi thật mềm
- Nếu Như Anh Đến (VNR011038772), line 1: Ngọt ngào đôi môi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày tình về chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh ngày mình chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng gọi tình lên ngôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh nồng nàn đôi môi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh chiều vàng thu rơi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng mình chỉ cần nhau thôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh nồng nàn đôi môi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Và ngày bên anh cho em yêu cuộc đời
- Nếu Như Anh Đến (VNR011038772), line 1: Ta chỉ cần nhau thôi yea
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh ngày mình chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng gọi tình lên ngôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh nồng nàn đôi môi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh chiều vàng thu rơi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng mình chỉ cần nhau thôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh nồng nàn đôi môi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh ngày mình chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng gọi tình lên ngôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh nồng nàn đôi môi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng chung đôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh chiều vàng thu rơi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng mình chỉ cần nhau thôi
- Nếu Như Anh Đến (VNR011038772), line 1: Em bên anh nồng nàn đôi môi
- Nếu Như Anh Đến (VNR011038772), line 1: Ngày dịu dàng chung đôi

## repeat added

- Bùa Yêu (QM7281803558), line 48: Yêu hay không yêu, không yêu hay yêu nói một lời
- Bùa Yêu (QM7281803558), line 49: Không yêu, yêu hay không yêu, không yêu hay yêu nói một lời thôi
- Qua Cơn Mê (USJ3V1129006), line 63: Tôi sẽ ươm thật nhiều
- Qua Cơn Mê (USJ3V1129006), line 64: Trái yêu thương đầy cành
- Qua Cơn Mê (USJ3V1129006), line 65: Hái đem cho mọi người
- Diễm Xưa (VNA0F2106402), line 17: Mưa vẫn mưa bay trên tầng tháp cổ
- Diễm Xưa (VNA0F2106402), line 18: Dài tay em mấy thuở mắt xanh xao
- Diễm Xưa (VNA0F2106402), line 19: Nghe lá thu mưa reo mòn gót nhỏ
- Diễm Xưa (VNA0F2106402), line 20: Đường dài hun hút cho mắt thêm sâu
- Trống Vắng (VNA0F2408499), line 18: Ngồi nhìn chiếc lá rụng rơi theo cội nguồn
- Trống Vắng (VNA0F2408499), line 19: Lá rơi, lá rơi
- Trống Vắng (VNA0F2408499), line 21: Nhớ thêm, nhớ thêm
- Trống Vắng (VNA0F2408499), line 23: Buồn? Vì ai?
- Trống Vắng (VNA0F2408499), line 24: Vì sao tôi bỗng thấy nỗi cô đơn trong lòng
- Trống Vắng (VNA0F2408499), line 25: Ai? Vì ai?
- Trống Vắng (VNA0F2408499), line 27: Có những hờn ghen nhỏ nhoi
- Trống Vắng (VNA0F2408499), line 28: Tiếc nuối làm chi yêu thương và dĩ vãng
- Trống Vắng (VNA0F2408499), line 31: Thà đừng biết đến làm chi!
- Trống Vắng (VNA0F2408499), line 35: Ngồi nhìn chiếc lá rụng rơi theo cội nguồn
- Trống Vắng (VNA0F2408499), line 36: Lá rơi, lá rơi
- Trống Vắng (VNA0F2408499), line 38: Ngồi nhìn chiếc lá rụng rơi theo cội nguồn
- Trống Vắng (VNA0F2408499), line 39: Lá rơi, lá rơi
- Lâu Đài Tình Ái (VNR011038646), line 6: Đón hai đứa chúng ta mà thôi.
- Lâu Đài Tình Ái (VNR011038646), line 7: Tinh tú trời cao thành vương miện sáng.
- Lâu Đài Tình Ái (VNR011038646), line 8: Khai lễ đăng quan vũ trụ chong đèn.
- Lâu Đài Tình Ái (VNR011038646), line 9: Hoàng hậu về cao sang quyền quý,
- Lâu Đài Tình Ái (VNR011038646), line 10: Đẹp nụ cười quân vương vừa ý,
- Lâu Đài Tình Ái (VNR011038646), line 11: Và lâu đài mang tên Tình Ái
- Lâu Đài Tình Ái (VNR011038646), line 12: Đón hai đứa chúng ta mà thôi.
- Lâu Đài Tình Ái (VNR011038646), line 13: Em ơi lâu đài tình ái đó
- Lâu Đài Tình Ái (VNR011038646), line 14: Chắc không có trên trần gian,
- Lâu Đài Tình Ái (VNR011038646), line 15: Anh đưa em vào bằng tiếng hát
- Lâu Đài Tình Ái (VNR011038646), line 16: Chắp đôi cánh nhung thiên thần.
- Lâu Đài Tình Ái (VNR011038646), line 17: Em ơi lâu đài tình ái đó
- Lâu Đài Tình Ái (VNR011038646), line 18: Sáng trong ánh tinh cầu xa
- Lâu Đài Tình Ái (VNR011038646), line 19: Cho nên cho dù nghìn năm qua,
- Lâu Đài Tình Ái (VNR011038646), line 20: Còn vấn vương đôi hồn hoa.
- Lâu Đài Tình Ái (VNR011038646), line 22: Cho mắt em xanh đến tận muôn đời.
- Lâu Đài Tình Ái (VNR011038646), line 23: Chuyện tình mình chưa nghe lừa dối,
- Lâu Đài Tình Ái (VNR011038646), line 24: Lời hẹn đầu chưa đi vào tối,
- Lâu Đài Tình Ái (VNR011038646), line 25: thì lâu đài mang tên Tình Ái,
- Lâu Đài Tình Ái (VNR011038646), line 26: Đón hai đứa chúng ta mà thôi.
- Lâu Đài Tình Ái (VNR011038646), line 27: Tinh tú trời cao thành vương miện sáng.
- Lâu Đài Tình Ái (VNR011038646), line 28: Khai lễ đăng quan vũ trụ chong đèn.
- Lâu Đài Tình Ái (VNR011038646), line 29: Hoàng hậu về cao sang quyền quý,
- Lâu Đài Tình Ái (VNR011038646), line 30: Đẹp nụ cười quân vương vừa ý,
- Lâu Đài Tình Ái (VNR011038646), line 31: Và lâu đài mang tên Tình Ái
- Lâu Đài Tình Ái (VNR011038646), line 32: Đón hai đứa chúng ta mà thôi.
- Lâu Đài Tình Ái (VNR011038646), line 33: Em ơi lâu đài tình ái đó
- Lâu Đài Tình Ái (VNR011038646), line 34: Chắc không có trên trần gian,
- Lâu Đài Tình Ái (VNR011038646), line 36: Chắp đôi cánh nhung thiên thần.
- Lâu Đài Tình Ái (VNR011038646), line 37: Em ơi lâu đài tình ái đó
- Lâu Đài Tình Ái (VNR011038646), line 38: Sáng trong ánh tinh cầu xa
- Lâu Đài Tình Ái (VNR011038646), line 39: Cho nên cho dù nghìn năm qua,
- Lâu Đài Tình Ái (VNR011038646), line 40: Còn vấn vương đôi hồn hoa.
- Lâu Đài Tình Ái (VNR011038646), line 41: Anh kết lầu hoa bằng thơ tình ái,
- Lâu Đài Tình Ái (VNR011038646), line 47: Chuyện tình mình chưa nghe lừa dối,
- Lâu Đài Tình Ái (VNR011038646), line 48: Lời hẹn đầu chưa đi vào tối,
- Lâu Đài Tình Ái (VNR011038646), line 49: thì lâu đài mang tên Tình Ái,
- Lâu Đài Tình Ái (VNR011038646), line 51: Chuyện tình mình chưa nghe lừa dối,
- Lâu Đài Tình Ái (VNR011038646), line 52: Lời hẹn đầu chưa đi vào tối,
- Lâu Đài Tình Ái (VNR011038646), line 53: thì lâu đài mang tên Tình Ái,

## repeat removed

- Hoa Hải Đường (FRX762098796), line 60: Mấy đời em thương...
- Chiec Khan Gio Am (QZCE61823934), line 39: Gửi cho em đêm lung linh và tiếng sóng nơi biển lớn
- Chiec Khan Gio Am (QZCE61823934), line 39: Gửi em những ngôi sao trên cao, tặng em chiếc khăn gió ấm
- Chiec Khan Gio Am (QZCE61823934), line 39: Để em thấy chẳng hề cô đơn , để em thấy mình gần bên nhau
- Chiec Khan Gio Am (QZCE61823934), line 39: Để em vững tin vào tình yêu hai chúng ta
- Chuyện Như Chưa Bắt Đầu (TCABS1324289), line 37: Từ trong con tim em cứ nhớ anh vô bờ
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 55: Để Mị nói cho mà nghe
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 55: Để Mị nói cho mà nghe
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 55: Để Mị nói...
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 55: Vì Mị còn trẻ
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 55: Để Mị nói

## sound added

- Em Của Ngày Hôm Qua (FR6V82609910), line 14: Ooh ooh ooh ooh
- Em Của Ngày Hôm Qua (FR6V82609910), line 16: Ooh ooh ooh ooh
- Em Của Ngày Hôm Qua (FR6V82609910), line 18: Ooh ooh ooh ooh
- Em Của Ngày Hôm Qua (FR6V82609910), line 20: Ooh ooh ooh ooh

## sound removed

- Lạc Trôi (FRX201661143), line 1: Ah ah
- Lạc Trôi (FRX201661143), line 51: Yeah ah ah
- Mắt Nai Cha Cha Cha (VNA0F1798413), line 72: Chu-chu-chu-chu, chu-chu-chu-chu
- Hoang Mang (VNA2C2200211), line 49: Oh oh oh
- Anh Nhớ Em (VNR011023844), line 42: Eh, eh, eh
- Anh Nhớ Em (VNR011023844), line 42: Eh, eh
- Nếu Như Anh Đến (VNR011038772), line 1: Hah hah hah

## words changed

- Khóc (DGA052072405), line 27: kia → cứ; rồi → gió (“Sao không cho bao nhiêu yêu thương kia nằm xuống / Cứ để gió cuốn xa”)
- Khóc (DGA052072405), line 35: chở → chờ (“Sao tim em vẫn chờ một nỗi sầu bơ vơ”)
- Anh Ơi Ở Lại (FR59R1907567), line 3: em → anh; anh → em (“Tại vì hôm mưa anh đưa chiếc ô / Đã làm trái tim em có cầu vồng”)
- Anh Ơi Ở Lại (FR59R1907567), line 7: anh → em; em → anh; nhỏ bé → ấm áp; - → anh; anh → -; anh → em (“Vì sợ cô đơn nên em mặc kệ đúng sai / Mặc kệ anh có đưa đôi bàn tay ấm áp cho ai / Chỉ cầu xin anh em đang rất đau / Đừng làm mắt em vương vấn thêm buồn”)
- Anh Ơi Ở Lại (FR59R1907567), line 12: em → anh; em → anh; - → em đi; đi em → - (“Anh ơi anh ở lại ở lại với em đi anh ở lại”)
- Anh Ơi Ở Lại (FR59R1907567), line 19: - → và (“Và đừng làm mắt em vương vấn thêm buồn”)
- Anh Ơi Ở Lại (FR59R1907567), line 24: nên dừng → anh ở (“Thật nhiều đớn đau mà người lo lắng đâu rồi / Anh ơi anh ở lại”)
- Anh Ơi Ở Lại (FR59R1907567), line 32: - → hoh (“Thật nhiều đau đớn chẳng còn mạnh mẽ do tình yêu hoh”)
- Lạc Trôi (FRX201661143), line 8: cánh hoa rụng rời → - (“Đường xưa nơi cố nhân từ giã biệt li”)
- Lạc Trôi (FRX201661143), line 22: vươn → vương (“Mưa bụi vương trên làn mi mắt”)
- Lạc Trôi (FRX201661143), line 31: trôn → chôn (“Chôn vùi theo làn mây / Yeah la la lá la”)
- Lạc Trôi (FRX201661143), line 38: từ → đường; cánh hoa rụng rời → -; mưa → mơ (“Đường xưa nơi cố nhân từ giã biệt li / Phận duyên mong manh rẽ lối trong mơ ngày tương phùng / Oh”)
- Lạc Trôi (FRX201661143), line 42: - → ai (“Thuyền ai qua sông lỡ quên vớt ánh trăng tàn nơi này”)
- Lạc Trôi (FRX201661143), line 55: oh → - (“Lối mòn đường vắng một mình ta / Ta đang lạc nơi nào / Nắng chiều vàng úa nhuộm ngày qua / Ta đang lạc nơi nào”)
- Nơi Tình Yêu Bắt Đầu (FRX202164819), line 11: dừng → ngừng (“Và thời gian ơi xin hãy ngừng chốn đây để những dấu yêu đong đầy”)
- Nơi Tình Yêu Bắt Đầu (FRX202164819), line 19: dừng → ngừng (“Và thời gian ơi xin hãy ngừng chốn đây để những dấu yêu đong đầy”)
- Nơi Tình Yêu Bắt Đầu (FRX202164819), line 23: dừng → ngừng (“Và thời gian ơi xin hãy ngừng chốn đây để những dấu yêu đong đầy”)
- Đếm Ngày Xa Em (FRX282087971), line 42: lên → thêm (“Nỗi nhớ em thì lại càng tăng thêm”)
- Đếm Ngày Xa Em (FRX282087971), line 50: lại → - (“Vì yêu em xa em quanh anh nay chỉ còn bóng tối”)
- Em Không Quay Về (FRX452103431), line 18: mơ → mưa (“Trong cơn mưa không có ai”)
- Hơn Cả Yêu (HKK972213796), line 11: anh → lòng (“Để đúng với cảm xúc trong lòng”)
- Cơn Mơ Băng Giá (QM48F1556305), line 7: trong → cho (“Nơi bình yên chẳng còn hoang vắng / Chẳng còn nhớ thương mơ hồ / Và cho cơn mộng kia yên lành khi bóng đêm về”)
- Cơn Mơ Băng Giá (QM48F1556305), line 21: trong → cho (“Nơi bình yên chẳng còn hoang vắng / Chẳng còn nhớ thương mơ hồ / Và cho cơn mộng kia yên lành khi bóng đêm về”)
- Nơi Tình Yêu Bắt Đầu (QM7281994556), line 13: này → và (“Và thời gian ơi xin hãy ngừng chốn đây”)
- Nơi Tình Yêu Bắt Đầu (QM7281994556), line 25: này → và (“Và thời gian ơi xin hãy ngừng chốn đây”)
- Nơi Tình Yêu Bắt Đầu (QM7281994556), line 30: - → em; em → - (“Để trắng lối em anh về”)
- Nơi Tình Yêu Bắt Đầu (QM7281994556), line 33: này → và (“Và thời gian ơi xin hãy ngừng chốn đây”)
- Em Gái Mưa (QMFME2228983), line 8: lạnh → lặng (“Rồi lặng người đến vô tận, trách sao được sự tàn nhẫn”)
- Chiec Khan Gio Am (QZCE61823934), line 22: về → đến (“Dường như anh nhớ đến em”)
- Chuyện Như Chưa Bắt Đầu (TCABS1324289), line 41: - → này (“Để cho lòng này nhẹ vơi nỗi sầu”)
- Mắt Nai Cha Cha Cha (VNA0F1798413), line 29: - → khao; khao → - (“Con tim ai khao khát đợi chờ”)
- Mắt Nai Cha Cha Cha (VNA0F1798413), line 42: mãi → mơ (“Để một người, một người ngồi mơ thẫn thờ”)
- Diễm Xưa (VNA0F2106402), line 10: nhỡ mai → nhớ mãi (“Nhớ mãi trong cơn đau vùi”)
- Diễm Xưa (VNA0F2106402), line 26: nhỡ mai → nhớ mãi (“Nhớ mãi trong cơn đau vùi”)
- Trống Vắng (VNA0F2408499), line 3: em → anh (“Rồi khi anh đến dịu êm trong cuộc đời”)
- Trống Vắng (VNA0F2408499), line 5: - → anh; anh → - (“Giờ đây sao trống vắng nhớ anh em buồn”)
- Trống Vắng (VNA0F2408499), line 9: em → anh (“Những lúc gặp nhau anh đâu nào có biết”)
- Trống Vắng (VNA0F2408499), line 12: hah → -; anh → em (“Thà rằng anh nói tiếng chia tay / Thà đừng biết đến để em không buồn đau”)
- Dấu Mưa (VNA0M1800501), line 41: nơi này → chờ mãi (“Chờ mãi chờ mãi một cảm giác quá lạ thường”)
- Suýt Nữa Thì... (VNA0M1811249), line 21: gói → có (“Ai cũng phải có cho mình khoảng trời ký ức”)
- Suýt Nữa Thì... (VNA0M1811249), line 24: ah → - (“Tình yêu anh vẫn thế vẫn mãi chôn vùi nơi đây ah”)
- Cơn Mưa Tình Yêu (VNA0M1925362), line 11: dâng → giăng (“Đừng vội làm cơn mưa giăng kín trong lòng em”)
- Cơn Mưa Tình Yêu (VNA0M1925362), line 31: dâng → giăng (“Đừng vội làm cơn mưa giăng kín trong lòng em”)
- Cơn Mưa Tình Yêu (VNA0M1925362), line 46: dâng → giăng (“Đừng vội làm cơn mưa giăng kín trong lòng em”)
- Cơn Mưa Tình Yêu (VNA0M1925362), line 52: - → đi (“Trọn đời mình bên nhau đi nhé anh tình yêu”)
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 31: năm → nằm; mê → men (“Vậy tại sao quả pao không nằm trên tay / Để bao trai làng chìm đắm trong men say”)
- Để Mị Nói Cho Mà Nghe (VNA0R1900087), line 37: chẳng → không (“Mị không cần một ai dắt tay, và hết hôm nay”)
- Hoang Mang (VNA2C2200211), line 4: tiến → -; - → đây; em → anh; em → anh (“Hãy đến đây bên anh và mãi luôn ở bên anh”)
- Thật Bất Ngờ (VNR011080863), line 68: - → từng ngày (“Từng ngày vội vội vàng đi qua”)

## Claude's own reasons, by song

- **Em Dạo Này (BGA471804541)**: done, started from lrclib 4828013: Em Dạo Này, Ngot, 202 s
  - Round 1: No changes. All 32 lines match what was heard, in order, including the final repeat of the chorus. The remaining differences look like speech-model mishearings. 'Ta ta ta ta ta' from the file tag was left out because nothing was heard in the break where it would fall (about 1:37–1:55).
- **Khóc (DGA052072405)**: done, started from the file tag
  - Round 1: The structure, repeats and ending already match what was heard; only three lines changed. L27: dropped the trailing 'kia'. L28: now 'Cứ để gió cuốn xa' (version 2), which matches the heard 'để gió cuốn'. L35: 'chở' changed to 'chờ' (version 2 and heard). No sung lines appear between 2:48 and 3:25.
  - Round 2: No changes. The lines, repeats and ending match what was heard, and nothing heard is left uncovered. The weak spots (the fast part around 1:50-2:00 and the last two lines) still fit the versions' words. Nothing was heard between 2:48 and 3:25.
- **Nơi Này Có Anh (FR10S1774874)**: done, started from the file tag
  - Round 1: No changes. The current lines follow the singing in order, with all three choruses written out. The weak chorus lines ("Cầm tay anh...") are in the expected places and look like mishearing. The "Oh... nhớ thương em" lines at 2:56–3:08 were barely picked up by the speech model, but both of the singer's versions have them, so they are kept.
- **Anh Ơi Ở Lại (FR59R1907567)**: done, started from the file tag (the test loop's own log is lost: changes against the tag)
- **Em Của Ngày Hôm Qua (FR6V82609910)**: done, started from lrclib 14913286: Em Cua Ngay Hom Qua, Son Tung M-TP, 233 s
  - Round 1: Added "Tạm biệt em" after "vậy đi" (in the singer's versions 1 and 3, in the unheard stretch from 2:00). Added the ooh lines to the first chorus to match the later ones, and put all oohs on their own lines. Split long lines into karaoke-length lines. Left out the intro lines, "no baby" and the extra closing lines because nothing heard supports them. The 2:00–2:10 lines rest on the lyrics versions only, so check them by ear.
  - Round 2: No changes. The heard singing is all covered; the only leftover is noise in the intro. The ooh lines, 'Hey, yeah', 'Yeah, yeah' and the 2:00–2:13 lines have little or no support from what was heard. They stay because the singer's versions have them and they fit the gaps, so check them by ear.
- **Lạc Trôi (FRX201661143)**: done, started from lrclib 10992909: Lạc Trôi - Sky Tour 2019, Sơn Tùng M-TP, 294 s
  - Round 1: Wrote the intro as two vocalise lines, as in the singer's file tag. Removed 'cánh hoa rụng rời' in both verses: only the whole mix picks it up, not the lead vocal, so it is likely a backing part. Fixed words: 'Trôn' to 'Chôn', 'vươn' to 'vương', 'Từ xưa' to 'Đường xưa', 'trong mưa' to 'trong mơ', and restored 'Thuyền ai'. Split long lines, including the la-la line. Wrote the post-chorus vocalise as two lines to fill its 12 s. Split the outro so each 'Ta đang lạc nơi nào' has its own line. The quiet passages and the outro were barely heard, so they follow the versions.
  - Round 2: No changes. The clearly heard lines match the current lyrics, and no singing is left uncovered. The weak lines (intro and outro vocalises, the quiet chorus openings at about 0:55-1:10 and 2:20-2:35, the last outro lines) were barely picked up by the speech model. The singer's versions support them and nothing heard contradicts them.
- **Nơi Tình Yêu Bắt Đầu (FRX202164819)**: done, started from lrclib 15873928: Nơi Tình Yêu Bắt Đầu, Bùi Anh Tuấn, 276 s
  - Round 1: Changed "dừng" to "ngừng" in all three choruses: the singer's file tag has it and it was heard every time. Order and repeats already match. I left out the tag's "Hoh" lines because nothing was heard where they would go. "trắng lối" stays, since the audio evidence is mixed between it and "chắn lối".
- **Đếm Ngày Xa Em (FRX282087971)**: done, started from the file tag
  - Round 1: L40: 'tăng lên' to 'tăng thêm', as heard and as in version 2, also by the singer. L48: removed 'lại', which was not heard and is not in versions 2 and 3. Split the long lines (L7, L12, L59) into shorter karaoke lines. Kept 'Đếm đếm đếm đếm': the model heard nothing there, but all versions have it and there is a gap for it.
  - Round 2: No changes. The current lyrics match the heard singing in order and repeats, and no singing is left uncovered. The weak spots (the English weekdays and 'Okay all week') are the model writing English as Vietnamese sounds. 'Đếm đếm đếm đếm' was not heard, but all versions have it and there is a gap for it, so it stays.
- **Tôi Không Tin (FRX282577880)**: done, started from the file tag
  - Round 1: No changes. The sung lines match what was heard, in order and with all repeats, and there is no uncovered singing that points to a missing line. The weak lines (the "Hoh" sounds and the closing thank-you) are in the singer's own version, and nothing heard clearly contradicts them. The speech model often misses sounds like these, so I kept them. The spoken thank-you around 2:19 was heard and stays.
- **Em Không Quay Về (FRX452103431)**: done, started from the file tag
  - Round 1: Changed one word in the first chorus: 'Trong cơn mơ' to 'Trong cơn mưa'. The speech model heard 'mưa', and it matches the other choruses and versions 2-4. The order and repeats already match what was heard. The intro and outro sounds and some 'Uh oah' lines have little or no support in what was heard, but they are kept because the singer's versions have them.
  - Round 2: No changes. The verses, rap, choruses and repeats match what was heard, with no uncovered singing apart from stray fragments in the intro and at the very end. The intro sounds, some 'Uh oah' and 'Không quay về' lines and the outro 'Uh oah' have weak or no support. They stay because the singer's versions have them and the evidence doesn't show they aren't sung.
- **Hoa Hải Đường (FRX762098796)**: done, started from the file tag
  - Round 1: Removed the stray tag fragment "thương)", which is not sung. Removed one of the two closing "Mấy đời em thương" lines, since only one is heard after "Đời anh sương gió mấy đời em thương". Kept "Để giờ em đi": it is weakly aligned but something is heard there. Did not add the faint "ơ" heard around 1:45-1:51, as it may be noise from the music.
  - Round 2: No changes. The current lines follow what is heard, including all repeats and the ending. "Để giờ em đi" is weakly aligned but kept, since something is sung there between the verse and the chorus. The faint "ơ" around 1:45-1:51 is left out, as it may be backing vocals or noise.
- **Xe Đạp (HKA411800155)**: done, started from the file tag
  - Round 1: No changes. The lines up to 3:48 match what was heard, including the repeats. L39-L41 had almost nothing heard, but they fit the timing of the first chorus exactly, and the end of L42 is heard at 4:05-4:15, so they are kept. The closing 'Hah' line could not be checked (nothing heard there). It is kept because the singer's file tag has it.
- **Hơn Cả Yêu (HKK972213796)**: done, started from lrclib 13307302: Hơn Cả Yêu (Vinahouse), Đức Phúc, 275 s
  - Round 1: Added three lines for the uncovered singing at 0:20-0:28 (Em-hay-hỏi / Em-m-m / Em-hay-hỏi, from version 5). Changed 'trong anh' to 'trong lòng' in the first verse, matching what was heard and versions 1 and 4. Split the two long second-verse lines as versions 1 and 4 do. Added nothing after 3:55, where only noise letters were heard.
  - Round 2: No changes. From L8 on, the lines match what was heard in order, including every repeat. The intro follows version 5 (275 s, the same length as this recording). L5-L7 are weak chopped vocal samples, and L6 (Em-m-m) has no support in what was heard, so it rests on version 5 alone. Only noise letters were heard after 3:55, so nothing was added there.
- **Cơn Mơ Băng Giá (QM48F1556305)**: done, started from lrclib 11605236: Cơn Mơ Băng Giá, Bằng Kiều, 282 s
  - Round 1: Changed "Và trong" to "Và cho" in both places, matching versions 1 and 3 and what was heard. Split the two long combined lines ("Nơi bình yên… / Chẳng còn…" and "Mưa sẽ thôi rơi / Con đường…") as versions 1 and 3 do. Left out the closing "Huh huh" from version 1 because nothing was heard there. Order and repeats are unchanged.
  - Round 2: No changes. All 41 lines match what was heard, in order and with every repeat. The weaker words at 2:58-3:06 are confirmed by the whole-mix transcript. The only uncovered audio, the stray letters before 0:30, looks like intro noise.
- **Bùa Yêu (QM7281803558)**: done, started from the file tag
  - Round 1: After the bridge (3:05–3:18), replaced the misplaced "Nếu anh có yêu" and its two hum lines with the chorus lines from Version 2, which match what was heard there ("không yêu yêu… nói một lời thôi"). The ending is now three "Nếu anh có yêu" lines (about 3:19, 3:28 and 3:36) with hums between them, following the song's usual 8.7 s spacing. The other hum lines stay: the speech model heard nothing there, but both of the singer's versions have them.
  - Round 2: No changes. The sung lines match what was heard, in order. The weak line at 3:04 is kept: it fits the chorus pattern in Version 2, and part of it was heard. The "Huh" lines are kept because both of the singer's versions have them, though the speech model heard nothing there, so they are unconfirmed.
- **Nơi Tình Yêu Bắt Đầu (QM7281994556)**: done, started from lrclib 33229426: Nơi tình yêu bắt đầu, Bằng Kiều và Mỹ Tâm, 267 s
  - Round 1: Added the missing line "Anh đã yêu em" before the final "Người ơi", since a second phrase was heard there and the singer's versions have it. Changed "Này thời gian" to "Và thời gian" in all three choruses, matching what was heard and versions 2 and 3. Changed the last chorus's first "Để trắng lối anh em về" to "em anh về", matching what was heard. Kept "Để em biết anh cần em" at about 3:47 although the speech model heard nothing there.
  - Round 2: No changes. The weak lines in the last chorus (about 3:35–3:50) fit its normal length and order, and parts of them were heard ("xin hãy làm tuyết rơi", "em anh về", "hãy làm tuyết rơi"). "Để em biết anh cần em" at about 3:47 was not heard, but it is kept because every version has it and there is room for it before "Và thời gian ơi".
- **Em Gái Mưa (QMFME2228983)**: done, started from the file tag
  - Round 1: Only L8 changed: "lạnh người" is now "lặng người", as in versions 2 and 3 and the repeat at L28. This is a judgement from the versions, since the speech model heard "lạnh" there. Order and repeats match what was heard. The closing English line is weakly supported, so I kept it as it was.
  - Round 2: No changes. The order and repeats match what was heard, and nothing sung is left uncovered. The closing English line (L56) is weakly supported, but the heard "ai can" fits "I can not" better than the other versions' "You can not", so I kept it.
- **Chiec Khan Gio Am (QZCE61823934)**: done, started from lrclib 10915587: chiec khan gio am, khanh phuong, 271 s
  - Round 1: 1) Second verse: 'nhớ về em' changed to 'nhớ đến em', which was heard and is in versions 1, 2 and 5. 2) Last chorus: removed 'Gửi cho em đêm lung linh…' and 'Gửi em những ngôi sao…' at 3:25-3:34, where neither the lead track nor the full mix has any singing. 3) Cut the next two lines to the fragments actually heard, 'Chẳng hề cô đơn' (about 3:35) and 'Vững tin' (about 3:39). This is the least certain change and worth checking by ear.
  - Round 2: No changes. The current lines match what was heard, and no singing is left uncovered. The short fragments 'Chẳng hề cô đơn' and 'Vững tin' (about 3:36-3:41) are supported by both the lead track and the full mix, though they are still worth checking by ear.
- **Vì Em Quá Yêu Anh (TCABS1319195)**: done, started from the file tag (the test loop's own log is lost: changes against the tag)
- **Chuyện Như Chưa Bắt Đầu (TCABS1324289)**: done, started from the file tag (the test loop's own log is lost: changes against the tag)
- **Phép Màu - Đàn Cá Gỗ Original Soundtrack (TCAJH2591780)**: done, started from the file tag
  - Round 1: No changes. The current lyrics follow the singer's own versions in sung order, with repeats written out, and match what was heard. The two ah lines at 2:00-2:10 are weakly supported (only "à" was heard at 2:00), but both versions have them. The short unclear sound at 3:09 is probably noise or the lead-in to "Qua bao khổ đau".
- **Qua Cơn Mê (USJ3V1129006)**: done, started from the file tag
  - Round 1: Added one more repeat of the closing three lines (Tôi sẽ ươm thật nhiều / Trái yêu thương đầy cành / Hái đem cho mọi người). It is heard at about 4:50-5:00 and no line covered it. The rest matches what was heard. 'Tôi lại về bên em' is heard as 'anh', but 'anh' is in no version, so 'Tôi' stays.
  - Round 2: No changes. Every sung part is covered in order, including the four closing repeats. The weak last line (L65) still matches what was heard, and nothing was heard from 2:02 to 2:45. 'Tôi lại về bên em' is heard as 'anh', but 'anh' is in no version, so 'Tôi' stays.
- **Tình Thôi Xót Xa (USJ3V1230176)**: incomplete, started from lrclib 23526520: Tình Thôi Xót Xa (Prod. Touliver), JUUN D, 172 s
  - Round 1: No changes made. From about 2:00 to 7:35 the lead singer sings a long passage that is in none of the versions. It looks like different or newly written words, with only scattered phrases echoing the original song. Only the opening verse and chorus (about 0:20-1:52) and the closing title phrase (about 7:36-7:41) match the versions. Current lines L17-L28 are spread over the unmatched passage and should not be trusted. A transcript of this recording's middle section is needed to complete the karaoke lyrics.
- **Mắt Nai Cha Cha Cha (VNA0F1798413)**: done, started from the file tag (the test loop's own log is lost: changes against the tag)
- **Diễm Xưa (VNA0F2106402)**: done, started from the file tag (the test loop's own log is lost: changes against the tag)
- **Trống Vắng (VNA0F2408499)**: done, started from lrclib 29872475: Trống Vắng, Đỗ Hoàng Hiệp, 141 s
  - Round 1: Reordered and completed the lyrics to match the singing, using the singer's own words (anh/em as in the file tag). Wrote out the second pass of the verses and chorus from about 3:25, which was missing. Replaced the two chorus lines wrongly placed after 5:00 with the verse opening, sung twice in the outro. The last line stops at "Rồi khi anh đến" because the recording ends there. I left out the faint sounds heard around 2:30-2:45 as likely noise during the instrumental break.
  - Round 2: No changes. The current lyrics match the sung order and repeats. The weak lines at 0:35 and 0:47 are kept because the same passage is clearly heard at 3:35-3:50. The faint sounds around 2:30-2:45 look like noise in the instrumental break, so they are left out.
- **Thuở Bống Là Người (VNA0F2408575)**: no lyrics, no versions
- **Dấu Mưa (VNA0M1800501)**: done, started from the file tag (the test loop's own log is lost: changes against the tag)
- **Suýt Nữa Thì... (VNA0M1811249)**: done, started from the file tag (the test loop's own log is lost: changes against the tag)
- **Hết Thương Cạn Nhớ (VNA0M1906212)**: done, started from the file tag
  - Round 1: No changes. The current lyrics follow the heard singing in order, including all the repeats, and no heard singing is left uncovered. The remaining differences look like speech model mishearings. The last line is marked CHECK, but it matches what was heard; the final word "buông" was not picked up, probably because it is drawn out or faint at the end.
- **Nàng Thơ (VNA0M1908145)**: done, started from the file tag
  - Round 1: No changes. The current lyrics match the singing in order, including all repeats. L32 is weak, but it falls where the final chorus starts, and the lines after it match, so it is kept. Version 2's extra verses were not heard in this recording.
- **Tháng Tư Là Lời Nói Dối Của Em (VNA0M1924883)**: done, started from lrclib 35814704: April’s Lie - Tháng Tư Là Lời Nói Dối Của Em, Hà Anh Tuấn, 302 s
  - Round 1: The current lyrics were the English version (April's Lie), but the recording is sung in Vietnamese. I replaced them with the singer's own Vietnamese lyrics, using version 1's line breaks. In line 2 I used "như khẽ" (version 2), which matches what was heard, instead of "đang khẽ". In the last chorus I kept "Những kỉ niệm" (version 1), which fits the audio better than "Nhưng cánh hoa".
  - Round 2: No changes. The lines match what was heard in sung order, including the repeats, and no singing is left uncovered. L39 "Giá như tôi một lần tin em" is weakly aligned and only partly heard, but both Vietnamese versions that include this ending have it there and its tail ("tin em") was heard, so I kept it.
- **Cơn Mưa Tình Yêu (VNA0M1925362)**: done, started from lrclib 9833338: Hà Anh Tuấn, Phương Linh | Cơn Mưa Tình Yêu, Hà Anh Tuấn, 296 s
  - Round 1: Two small word fixes; order and repeats already match what was heard. Last chorus: added "đi" in "Trọn đời mình bên nhau đi nhé anh tình yêu", which was heard there and is in versions 1 and 4. Changed "dâng kín" to "giăng kín" in all three choruses, following the file tag and what was heard in the first and last chorus. The unheard intro sounds are only noise, so no lines were added for them.
  - Round 2: No changes. All 55 lines match what was heard, in order and with every repeat, and no singing after the intro is left uncovered. The intro letters ("nan tan an") look like noise during the music, and the final "Huh" in versions 1 and 4 was not heard, so neither was added.
- **Đừng Làm Trái Tim Anh Đau (VNA0M1936465)**: done, started from the file tag
  - Round 1: No changes. The verses and choruses match what was heard, in order, with every repeat written out. The weak lines (Chỉ cần có thấy thế thôi, Còn đắn đo, Được đứng bên em, Rồi ngày ấy) sit in matching time slots, and the whole mix partly picks up most of them, so they stay. The la-la outro could not be confirmed from the transcript. It is kept as the singer's own version has it, since the speech model caught traces of "Đừng làm trái tim anh đau" between the la-la lines.
- **Có Chàng Trai Viết Lên Cây (Original) (VNA0M1940250)**: done, started from lrclib 12524299: Có Chàng Trai Viết Lên Cây - DJ Version, Phan Mạnh Quỳnh, 212 s
  - Round 1: No changes. All 47 lines match what was heard, in order, with every repeat written out. The sounds heard before 0:54 look like noise from the intro music. The "Hah" in some versions was not heard, so it is left out.
- **Để Mị Nói Cho Mà Nghe (VNA0R1900087)**: done, started from the file tag
  - Round 1: Added the missing hook lines after the first chorus (Để Mị..., Mị..., Nói, Party), as heard from 1:05 to 1:25 and written in version 2. Removed the five closing lines after 2:42: the aligner's sureness is near zero and only noise was heard there, so the outro looks instrumental or chopped. This is worth checking by ear. Changed to 'nằm trên tay', 'men say' and 'Mị không cần' to match what was heard and the singer's other versions. Split the long bridge lines into karaoke-length lines.
  - Round 2: No changes. The current lines match what was heard, in order and with repeats. 'Party' is weak, but 'bà ri' heard just before it fits, and it is in the singer's versions. The singing heard after 2:43 is only noise letters, so I did not add the closing hook back. Check 1:20-1:28 and 2:43-3:09 by ear.
- **Yêu Lại Từ Đầu (VNA0R1900164)**: done, started from the file tag
  - Round 1: No changes. The current lyrics follow the singer's own version and fit the recording: verse, chorus, "Yêu lại từ đầu", verse, chorus, "Yêu lại từ đầu", then a double chorus and the closing line. The weak spots (first chorus at 0:49-1:09 and the final chorus at 2:55-3:18) are poorly heard in the lead vocal. The whole mix supports the first chorus, and "quay trở về" at about 3:05 falls where the final chorus's third line should be. No heard singing is left uncovered.
- **Giấc Mơ Trưa (VNA0R2001023)**: done, started from the file tag
  - Round 1: No changes, but these lyrics are NOT verified against the recording. The speech model heard no words, only stray sounds (an, n, tan), and every line has near-zero sureness, so the line times are unreliable too. The current lyrics follow the singer's own file tag, which matches the singer's lrclib version except for the last line (tới / vắng), and nothing heard can settle that. Check the audio and vocal separation: the vocal track may be empty, badly separated or instrumental. The lrclib version is listed at 342 s while this recording is 254 s, so it may also be a different cut with fewer repeats.
- **Anh Là Ngoại Lệ Của Em (VNA112300858)**: done, started from the file tag
  - Round 1: No changes. The current lines follow the sung order, including both choruses and the outro, and match what was heard. No heard singing clearly points to a missing line or repeat.
- **Hoang Mang (VNA2C2200211)**: done, started from lrclib 3851521: Hoang Mang, Hồ Quỳnh Hương, 255 s
  - Round 1: Line 4 now reads "Hãy đến đây bên anh và mãi luôn ở bên anh", using version 3's wording (with its "đên" typo fixed), which matches what was heard. Removed "Oh oh oh" after "chia tay nhau đi": only one version has it, nothing was heard there, the aligner's sureness is 0.02, and there is little room before the last chorus. Kept the intro and ending sung sounds, though neither could be confirmed from what was heard.
  - Round 2: No changes. The sung lines match what was heard, in order and with all repeats. The intro and ending sung sounds come from the singer's versions, but the speech model heard nothing there, so they are unconfirmed.
- **Anh Nhớ Em (VNR011023844)**: done, started from the file tag (the test loop's own log is lost: changes against the tag)
- **Lâu Đài Tình Ái (VNR011038646)**: done, started from the file tag (the test loop's own log is lost: changes against the tag)
- **Nếu Như Anh Đến (VNR011038772)**: done, started from the file tag (the test loop's own log is lost: changes against the tag)
- **Khi Người Lớn Cô Đơn (VNR011051542)**: done, started from the file tag
  - Round 1: No changes. The lines match what was heard, in order and with the right repeats. L45-L46 (4:38-4:51) are weak, but every version has this chorus repeat there and the time gap fits two lines, so I kept them. The sounds heard at 0:17-0:28 look like noise during the intro.
- **Thật Bất Ngờ (VNR011080863)**: done, started from lrclib 23296441: Thật Bất Ngờ, Truc Nhan, 212 s
  - Round 1: Changed line 62 from "Vội vội vàng đi qua" to "Từng ngày vội vội vàng đi qua", as in the file tag. "n ngày vội" was heard from about 3:00, before that line's aligned start. Everything else matches what was heard. The two "Uhm" lines are kept: the lyrics versions have sounds there, but the speech model heard nothing, so they are unconfirmed.
  - Round 2: The words, order and repeats match what was heard. I only split the long lines into shorter karaoke lines, using the breaks in the file tag and version 3: the "Trên bản tin…", "Và màn hình ti vi…" and "…ôi thật bất ngờ" lines. The two "Uhm" lines are kept but unconfirmed, as the speech model heard nothing there.
  - Round 3: No changes. The words, order and repeats match what was heard. The two "Uhm" lines are still unconfirmed: the speech model heard nothing there, but the singer's versions show sung sounds at those points.
