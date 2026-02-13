const express = require("express");
const { exec } = require("child_process");
const path = require("path");
const fs = require("fs");

const app = express();

// ----------------- Setup EJS -----------------
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// ----------------- Middleware -----------------
app.use(express.static("public")); // serve CSS, JS, images
app.use(express.json()); // parse JSON from frontend

// ----------------- Download Folder -----------------
const DOWNLOADS = path.join(__dirname, "downloads");
if (!fs.existsSync(DOWNLOADS)) fs.mkdirSync(DOWNLOADS, { recursive: true });

// ----------------- Path to yt-dlp -----------------
const YTDLP_PATH = "C:\\yt-dlp\\yt-dlp.exe"; // update if yours is different

// ----------------- YouTube to MP3 Conversion -----------------
app.post("/convert", (req, res) => {
  const url = req.body.url;
  if (!url) return res.status(400).send({ error: "No URL provided" });

  // Remove playlist parameters (&list=...) to force single video download
  const cleanUrl = url.split("&list=")[0];

  // Generate unique filename for MP3
  const timestamp = Date.now();
  const outputPath = path.join(DOWNLOADS, `${timestamp}.mp3`);

  // yt-dlp command
  const cmd = `"${YTDLP_PATH}" -x --audio-format mp3 --restrict-filenames -o "${outputPath}" "${cleanUrl}"`;
  console.log("Running command:", cmd);

  exec(cmd, (err, stdout, stderr) => {
    if (err) {
      console.error("yt-dlp error:", err);
      console.error("stdout:", stdout);
      console.error("stderr:", stderr);
      return res.status(500).send({ error: "Conversion failed. Check server console." });
    }

    console.log("yt-dlp success:", stdout);

    // Send the MP3 file to the user
    res.download(outputPath, "audio.mp3", (err) => {
      if (err) console.error("Download error:", err);

      // Delete the temporary MP3 after sending
      fs.unlink(outputPath, () => {});
    });
  });
});

// ----------------- Routes for Pages -----------------
app.get("/", (req, res) => res.render("home"));
app.get("/about", (req, res) => res.render("about"));
app.get("/privacy", (req, res) => res.render("privacy"));

// ----------------- Start Server -----------------
app.listen(3000, () => {
  console.log("Server running at http://localhost:3000");
});
