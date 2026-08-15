document.getElementById("openBtn").addEventListener("click", () => {
  const text = document.getElementById("links").value;
  const urls = text.split("\n").map(u => u.trim()).filter(u => u.length > 0);

  urls.forEach(url => {
    if (!url.startsWith("http")) {
      url = "https://" + url;
    }
    chrome.tabs.create({ url: url });
  });
});