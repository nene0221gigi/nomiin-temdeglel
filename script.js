const STORAGE_KEY = "nomyn-urguu-data-v1";
const defaultData = {
  goal: 24,
  books: [
    {id:"sample-1",title:"Тунгалаг Тамир",author:"Чадраабалын Лодойдамба",category:"Монгол уран зохиол",pages:620,status:"finished",rating:5,summary:"Чингис хааны үеийн Монголын түүхийг өгүүлсэн түүхэн роман.",swap:false},
    {id:"sample-2",title:"Пиранези",author:"Сюзанна Кларк",category:"Уран сэтгэмж",pages:272,status:"reading",rating:0,summary:"Төгсгөлгүй танхимтай нууцлаг ордонд амьдардаг эрийн тухай уран сэтгэмжийн зохиол."},
    {id:"sample-3",title:"Нууц түүх",author:"Донна Тартт",category:"Сэтгэл зүйн роман",pages:0,status:"want",rating:0,summary:"Сонгодог хэлний ангийн оюутнуудын нууц, гэмт хэргийн тухай."}
  ],
  notes: []
};
let data;
try { data = JSON.parse(localStorage.getItem(STORAGE_KEY)) || structuredClone(defaultData); }
catch { data = structuredClone(defaultData); }
let activeFilter = "all";
let pendingCover = null;
const coverHtml = (b, cls="cover") => b.cover
  ? `<img class="${cls}" src="${b.cover}" alt="${escapeHtml(b.title)}">`
  : `<div class="${cls} cover-ph" style="--h:${[...b.title].reduce((s,c)=>s+c.charCodeAt(0),0)%360}">${escapeHtml(b.title.slice(0,1))}</div>`;
const rateStars = b => [1,2,3,4,5].map(n => `<button class="star ${n<=b.rating?"on":""}" data-rate="${n}" data-id="${b.id}" aria-label="${n} од">★</button>`).join("");

const $ = (id) => document.getElementById(id);
const save = () => localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
const statusText = (status) => ({finished:"Уншиж дууссан",reading:"Уншиж буй",want:"Унших"}[status] || "Унших");

function render() {
  const query = $("searchInput").value.trim().toLowerCase();
  const filtered = data.books.filter(book => {
    const matchesFilter = activeFilter === "all" || book.status === activeFilter;
    const matchesQuery = `${book.title} ${book.author} ${book.category}`.toLowerCase().includes(query);
    return matchesFilter && matchesQuery;
  });
  $("bookGrid").innerHTML = filtered.map(book => `
    <article class="book-card">
      ${coverHtml(book)}
      <div class="book-body">
      <div class="book-meta">${escapeHtml(book.category || "Ном")} · ${statusText(book.status)} · ${Number(book.pages)||0} хуудас${book.swap ? " · ⇄ Солилцоно" : ""}</div>
      <h3>${escapeHtml(book.title)}</h3>
      <div class="book-author">${escapeHtml(book.author || "Зохиолч тодорхойгүй")}</div>
      ${book.summary ? `<p class="summary">${escapeHtml(book.summary)}</p>` : ""}
      <div class="book-bottom">
        <span class="stars">${rateStars(book)}</span>
        <div class="book-actions">
          <button class="small-btn" data-action="edit" data-id="${book.id}">Засах</button>
          <button class="small-btn" data-action="delete" data-id="${book.id}">Устгах</button>
        </div>
      </div></div>
    </article>`).join("");
  $("emptyMessage").hidden = filtered.length > 0;
  $("journalBook").innerHTML = '<option value="">Ном сонгоно уу</option>' + data.books.map(b => `<option value="${b.id}">${escapeHtml(b.title)}</option>`).join("");
  renderNotes();
  renderStats();
  renderExchange();
}

function renderExchange() {
  const top = data.books.filter(b => b.rating > 0).sort((a,b) => b.rating - a.rating);
  $("topList").innerHTML = top.length ? top.map(b => `<div class="mini">${coverHtml(b,"thumb")}<div><b>${escapeHtml(b.title)}</b><div class="stars">${rateStars(b)}</div>${b.review ? `<small>${escapeHtml(b.review)}</small>` : ""}</div></div>`).join("") : '<p class="empty-message" style="display:block">Одоохондоо оноо өгсөн ном алга.</p>';
  const swaps = data.books.filter(b => b.swap);
  $("swapList").innerHTML = swaps.length ? swaps.map(b => `<div class="mini">${coverHtml(b,"thumb")}<div><b>${escapeHtml(b.title)}</b><small>${escapeHtml(b.author || "")}</small></div></div>`).join("") : '<p class="empty-message" style="display:block">“Засах” дээр дарж номоо солилцоход бэлэн гэж тэмдэглээрэй.</p>';
  if (document.activeElement !== $("contactInput")) $("contactInput").value = data.contact || "";
}

function renderStats() {
  const finished = data.books.filter(b => b.status === "finished");
  const pages = finished.reduce((sum,b) => sum + (Number(b.pages)||0),0);
  const rated = data.books.filter(b => Number(b.rating)>0);
  const avg = rated.length ? (rated.reduce((s,b)=>s+Number(b.rating),0)/rated.length).toFixed(1) : "—";
  $("readCount").textContent = finished.length;
  $("goalSmall").textContent = data.goal;
  $("pageCount").textContent = pages.toLocaleString("en-US");
  $("averageRating").textContent = avg;
  $("noteCount").textContent = data.notes.length;
  const percent = Math.min(100, Math.round(finished.length / Math.max(1,data.goal) * 100));
  $("goalProgressText").textContent = `${finished.length} / ${data.goal} ном (${percent}%)`;
  $("bookProgress").style.width = `${percent}%`;
  $("pageProgressText").textContent = `${pages.toLocaleString("en-US")} хуудас`;
  $("goalHint").textContent = finished.length >= data.goal ? "Баяр хүргэе! Та жилийн зорилгодоо хүрлээ." : `Жилийн зорилгодоо хүрэхэд дахин ${Math.max(0,data.goal-finished.length)} ном үлдлээ.`;
}

function renderNotes() {
  $("notesList").innerHTML = data.notes.length ? data.notes.slice().reverse().map(note => `
    <article class="note-card">
      <div class="note-date">${escapeHtml(note.bookTitle)} · ${new Date(note.createdAt).toLocaleDateString("mn-MN")}</div>
      <h3>${escapeHtml(note.title || "Хувийн тэмдэглэл")}</h3>
      ${note.mood ? `<div class="book-author">${escapeHtml(note.mood)}</div>` : ""}
      <p>${escapeHtml(note.text)}</p>
      <button class="small-btn" data-note-delete="${note.id}">Устгах</button>
    </article>`).join("") : '<p class="empty-message">Одоогоор тэмдэглэл алга байна.</p>';
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[char]));
}

function openBookDialog(book = null) {
  $("bookForm").reset();
  $("editBookId").value = book?.id || "";
  $("dialogTitle").textContent = book ? "Ном засах" : "Шинэ ном нэмэх";
  $("bookTitle").value = book?.title || "";
  $("bookAuthor").value = book?.author || "";
  $("bookCategory").value = book?.category || "";
  $("bookPages").value = book?.pages || "";
  $("bookStatus").value = book?.status || "want";
  $("bookRating").value = String(book?.rating || 0);
  $("bookSummary").value = book?.summary || "";
  $("bookReview").value = book?.review || "";
  $("bookSwap").checked = !!book?.swap;
  pendingCover = book?.cover || null;
  $("coverHint").textContent = book?.cover ? "Одоогийн зураг хадгалагдсан. Шинийг сонговол солигдоно." : "";
  $("bookDialog").showModal();
}

$("addBookTop").addEventListener("click", () => openBookDialog());
$("bookCover").addEventListener("change", event => {
  const file = event.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    const scale = Math.min(1, 360 / img.width), c = document.createElement("canvas");
    c.width = img.width * scale; c.height = img.height * scale;
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    pendingCover = c.toDataURL("image/jpeg", 0.8);
    $("coverHint").textContent = "Зураг бэлэн боллоо ✓";
    URL.revokeObjectURL(img.src);
  };
  img.src = URL.createObjectURL(file);
});
document.addEventListener("click", event => {
  const s = event.target.closest("[data-rate]");
  if (!s) return;
  const book = data.books.find(b => b.id === s.dataset.id);
  if (book) { book.rating = Number(s.dataset.rate); save(); render(); }
});
$("contactInput").addEventListener("input", e => { data.contact = e.target.value; save(); });
$("shareSwap").addEventListener("click", async () => {
  const list = data.books.filter(b => b.swap).map(b => `• ${b.title}${b.author ? " — " + b.author : ""}`).join("\n");
  const text = `Миний солилцох номнууд:\n${list || "(одоохондоо алга)"}\n${data.contact ? "Холбоо барих: " + data.contact : ""}`;
  try { await navigator.clipboard.writeText(text); alert("Жагсаалт хуулагдлаа. Найзууддаа илгээгээрэй!"); }
  catch { prompt("Энийг хуулж аваарай:", text); }
});
$("cancelBook").addEventListener("click", () => $("bookDialog").close());
$("bookForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = $("editBookId").value || (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
  const book = {
    id, title:$("bookTitle").value.trim(), author:$("bookAuthor").value.trim(),
    category:$("bookCategory").value.trim(), pages:Math.max(0,Number($("bookPages").value)||0),
    status:$("bookStatus").value, rating:Number($("bookRating").value),
    summary:$("bookSummary").value.trim(), review:$("bookReview").value.trim(), swap:$("bookSwap").checked, cover:pendingCover
  };
  const index = data.books.findIndex(b => b.id === id);
  if (index >= 0) data.books[index] = book; else data.books.push(book);
  save(); $("bookDialog").close(); render();
});

$("bookGrid").addEventListener("click", event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const book = data.books.find(b => b.id === button.dataset.id);
  if (!book) return;
  if (button.dataset.action === "edit") openBookDialog(book);
  if (button.dataset.action === "delete" && confirm(`“${book.title}” номыг устгах уу?`)) {
    data.books = data.books.filter(b => b.id !== book.id);
    data.notes = data.notes.filter(n => n.bookId !== book.id);
    save(); render();
  }
});

$("filters").addEventListener("click", event => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  activeFilter = button.dataset.filter;
  document.querySelectorAll(".filter").forEach(b => b.classList.toggle("active", b === button));
  render();
});
$("searchInput").addEventListener("input", render);

$("saveNote").addEventListener("click", () => {
  const bookId = $("journalBook").value;
  const text = $("journalText").value.trim();
  if (!bookId) return alert("Эхлээд номоо сонгоно уу.");
  if (!text) return alert("Тэмдэглэлийн хэсэгт бичвэр оруулна уу.");
  const book = data.books.find(b => b.id === bookId);
  data.notes.push({
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    bookId, bookTitle:book.title, title:$("journalTitle").value.trim(),
    mood:$("journalMood").value.trim(), text, createdAt:new Date().toISOString()
  });
  $("journalTitle").value = ""; $("journalMood").value = ""; $("journalText").value = "";
  save(); render();
});
$("notesList").addEventListener("click", event => {
  const button = event.target.closest("[data-note-delete]");
  if (!button) return;
  if (confirm("Энэ тэмдэглэлийг устгах уу?")) {
    data.notes = data.notes.filter(n => n.id !== button.dataset.noteDelete);
    save(); render();
  }
});
$("editGoal").addEventListener("click", () => {
  const value = prompt("Жилийн унших номын зорилгоо оруулна уу:", data.goal);
  if (value === null) return;
  const goal = Number(value);
  if (!Number.isInteger(goal) || goal < 1 || goal > 500) return alert("1–500 хооронд бүхэл тоо оруулна уу.");
  data.goal = goal; save(); renderStats();
});

render();
