# Pipheroes — Bahasa Melayu

Repository deployment untuk laman web Pipheroes versi Bahasa Melayu.

- **Laman web:** https://myy.pipheroes.com/
- **Bahasa:** Bahasa Melayu
- **Locale:** `my`
- **Sumber kandungan utama:** [pipheroes-blog](https://github.com/pipheroes/pipheroes-blog)

## Tujuan repository

Repository ini ialah destinasi deployment untuk laman Bahasa Melayu. Artikel dan halaman diuruskan dalam repository utama `pipheroes-blog`, bukan disunting secara manual di sini.

Workflow deployment dalam `pipheroes-blog` akan membina laman web dan menerbitkan kandungan daripada `dist/my/` ke branch `gh-pages` repository ini.

## Deployment

1. Tetapkan GitHub Pages kepada **Deploy from a branch**.
2. Pilih branch `gh-pages` dan folder `/(root)`.
3. Pastikan custom domain kekal sebagai `myy.pipheroes.com`.
4. Fail `CNAME` dalam hasil deployment mesti mengandungi domain tersebut.

Deployment automatik memerlukan Actions secret `PIPHEROES_DEPLOY_TOKEN` dalam repository utama, dengan kebenaran Contents read/write untuk repository ini.

## Pengurusan kandungan

Tambah dan kemas kini artikel Bahasa Melayu melalui repository utama:

- [Pipheroes Blog](https://github.com/pipheroes/pipheroes-blog)

Hanya kandungan berstatus `published` akan dimasukkan dalam build produksi. Kandungan draft tidak diterbitkan.

## Nota

- Repository ini khusus untuk output laman web Bahasa Melayu.
- Jangan ubah DNS atau domain Blogger sedia ada melalui repository ini.
- Tetapan DNS dan GitHub Pages diuruskan secara berasingan daripada proses build.
