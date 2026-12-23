// Serverless Function Vercel: /api/ai
// Pastikan GEMINI_API_KEY sudah diatur di Environment Variables Vercel.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method tidak diizinkan. Gunakan POST.' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY belum diatur di server/Vercel.' });
  }

  try {
    const { tipe = 'analisis', pertanyaan = '', data = {} } = req.body || {};
    const { n, p, k, pmf, cdf, ge, mean, std } = data;

    const ringkasan =
      `Parameter Lab Kontrol Kualitas (Distribusi Binomial): ` +
      `n=${n} lampu, peluang cacat p=${p}, batas cacat k=${k}. ` +
      `Hasil: P(X=${k})=${pmf}, P(X<=${k})=${cdf}, P(X>=${k})=${ge}, Mean=${mean}, Standar Deviasi=${std}.`;

    let prompt = '';
    if (tipe === 'kasus') {
      prompt = `${ringkasan}
Buat 1 studi kasus nyata dan ringkas di dunia manufaktur/kontrol kualitas lampu LED yang sesuai dengan angka di atas. Sertakan kesimpulan apakah kiriman layak diterima.`;
    } else if (tipe === 'rekomendasi') {
      prompt = `${ringkasan}
Berikan 3 rekomendasi praktis kontrol kualitas (QC) untuk tim inspeksi pabrik berdasarkan peluang penerimaan dan risiko cacat di atas.`;
    } else if (tipe === 'tanya') {
      prompt = `${ringkasan}
Jawab pertanyaan pengguna berikut secara jelas, singkat, dan mudah dipahami dalam Bahasa Indonesia:
"${pertanyaan}"`;
    } else {
      prompt = `${ringkasan}
Berikan analisis ringkas dan mudah dipahami dalam Bahasa Indonesia: apa arti P(X=${k}), peluang batch diterima P(X<=${k}), dan apakah proses produksi ini tergolong aman atau berisiko.`;
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.6, maxOutputTokens: 600 }
      })
    });

    const result = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({
        error: result?.error?.message || 'Gagal memanggil Gemini API.'
      });
    }

    const text = result?.candidates?.[0]?.content?.parts?.[0]?.text || 'Tidak ada teks balasan.';
    return res.status(200).json({ text });
  } catch (error) {
    return res.status(500).json({ error: error.message || 'Terjadi kesalahan server.' });
  }
}
