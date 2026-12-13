"use client";
import { useEffect, useState, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Orbit,
  ImagePlus,
  MoveHorizontal,
  Link2,
  Power,
  Download,
  Check,
  X,
} from "lucide-react";
import { draw } from "@/lib/scene";
import { start, names, diameters, price, type Design } from "@/lib/design";
const api = (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/api/items";
export default function Studio({ en, id }: { en: boolean; id?: string }) {
  const [d, set] = useState(start),
    [busy, wait] = useState(!!id),
    [error, fail] = useState(""),
    [link, share] = useState(""),
    [copied, copy] = useState(false);
  const [room, showRoom] = useState<import("@/lib/scene").Room | null>(null);
  const file = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const image = room?.image;
    return () => image?.close();
  }, [room?.image]);
  async function loadPhoto(photo?: File) {
    if (!photo) return;
    try {
      if (
        photo.size > 12000000 ||
        !["image/jpeg", "image/png", "image/webp"].includes(photo.type)
      )
        throw Error();
      const image = await createImageBitmap(photo);
      showRoom({ image, x: 50, y: 35, zoom: 48 });
      fail("");
    } catch {
      fail(
        t(
          "Выберите JPEG, PNG или WebP до 12 МБ.",
          "Choose JPEG, PNG or WebP up to 12 MB.",
        ),
      );
    }
  }
  const canvas = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    drag = useRef(0),
    previous = useRef(82);
  const t = (ru: string, english: string) => (en ? english : ru);
  const finishes = en
    ? ["Brass", "Copper", "Steel", "Graphite"]
    : ["Латунь", "Медь", "Сталь", "Графит"];
  const cm = t("см", "cm");
  useEffect(() => {
    document.documentElement.lang = en ? "en" : "ru";
    if (!id) return;
    let active = true;
    fetch(api + "?id=" + encodeURIComponent(id))
      .then(async (r) => {
        if (!r.ok) throw Error();
        const data = await r.json();
        if (active) set(data.settings);
      })
      .catch(() => {
        if (active)
          fail(
            en
              ? "Could not load saved design"
              : "Не удалось открыть сохранённый вариант",
          );
      })
      .finally(() => {
        if (active) wait(false);
      });
    return () => {
      active = false;
    };
  }, [id, en]);
  useEffect(() => {
    const node = canvas.current!;
    let frame = 0;
    const paint = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => draw(node, d, room));
    };
    const obs = new ResizeObserver(paint);
    obs.observe(node);
    paint();
    return () => {
      cancelAnimationFrame(frame);
      obs.disconnect();
    };
  }, [d, room]);
  function change(diff: Partial<Design>) {
    if (busy) return;
    set((old) => ({ ...old, ...diff }));
    fail("");
    share("");
    copy(false);
  }
  async function save() {
    if (link) {
      dialog.current?.showModal();
      return;
    }
    wait(true);
    fail("");
    try {
      const r = await fetch(api, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(d),
      });
      if (!r.ok) throw Error();
      const url = new URL(location.href);
      url.searchParams.set("id", (await r.json()).id);
      share(url.href);
      dialog.current?.showModal();
    } catch {
      fail(
        t(
          "Не удалось сохранить. Попробуйте снова.",
          "Save failed. Please retry.",
        ),
      );
    } finally {
      wait(false);
    }
  }
  const total = price(d).toLocaleString(en ? "en-US" : "ru-RU") + " ₽";
  const rotate = (a: number) =>
    change({ angle: ((((Math.round(a) + 180) % 360) + 360) % 360) - 180 });
  function download() {
    const out = document.createElement("canvas");
    out.width = 1200;
    out.height = 1440;
    const c = out.getContext("2d")!;
    c.fillStyle = "#1a1714";
    c.fillRect(0, 0, 1200, 1440);
    const node = canvas.current!,
      scale = Math.min(1200 / node.width, 1020 / node.height);
    c.drawImage(
      node,
      600 - (node.width * scale) / 2,
      0,
      node.width * scale,
      node.height * scale,
    );
    c.fillStyle = "#eed0a0";
    c.font = "32px sans-serif";
    c.fillText("O R B I T A    /    0" + (d.model + 1), 75, 1090);
    c.fillStyle = "white";
    c.font = "100px Georgia";
    c.fillText(names[d.model], 70, 1210);
    c.font = "38px sans-serif";
    c.fillText(total, 820, 1200);
    c.font = "32px sans-serif";
    c.fillText(
      [
        finishes[d.finish],
        "Ø " + diameters[d.size] + " " + cm,
        2200 + 23 * d.warm + " K",
        d.power + "%",
      ].join("     /     "),
      75,
      1330,
    );
    const a = document.createElement("a");
    a.href = out.toDataURL();
    a.download = "Orbita-" + names[d.model] + ".png";
    a.click();
  }
  return (
    <main>
      <header>
        <b>
          <Orbit size={32} strokeWidth={1.35} />
          ORBITA
        </b>
        <small>LIGHTING STUDIO</small>
        <button className="export" onClick={download} disabled={busy}>
          <Download size={16} />
          {t("Скачать эскиз", "Export image")}
        </button>
      </header>
      <section className={room ? "stage photo" : "stage"}>
        <input
          hidden
          type="file"
          ref={file}
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            loadPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button
          className="photoBtn"
          onClick={() => (room ? showRoom(null) : file.current?.click())}
        >
          {room ? <X size={16} /> : <ImagePlus size={16} />}
          {room
            ? t("Убрать фото", "Clear photo")
            : t("В моей комнате", "Try in my room")}
        </button>
        <div className="title">
          <small>{t("Подвесной светильник", "Pendant light")}</small>
          <h1>{names[d.model]}</h1>
        </div>
        <canvas
          ref={canvas}
          tabIndex={0}
          role="slider"
          aria-label={t("Поворот светильника", "Light rotation")}
          aria-valuenow={d.angle}
          aria-valuemin={-180}
          aria-valuemax={180}
          onKeyDown={(e) => {
            if (
              ["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(
                e.key,
              )
            ) {
              e.preventDefault();
              rotate(d.angle + (/Right|Up/.test(e.key) ? 10 : -10));
            }
          }}
          onPointerDown={(e) => {
            drag.current = e.clientX - d.angle * 1.5;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              rotate((e.clientX - drag.current) / 1.5);
          }}
        />
        <footer>
          <button
            aria-label={t("Предыдущая модель", "Previous model")}
            onClick={() => change({ model: (d.model + 2) % 3 })}
          >
            <ArrowLeft />
          </button>
          <span>
            0{d.model + 1} <i>/ 03</i>
          </span>
          <button
            aria-label={t("Следующая модель", "Next model")}
            onClick={() => change({ model: (d.model + 1) % 3 })}
          >
            <ArrowRight />
          </button>
          <div className="hint">
            <MoveHorizontal size={18} />
            {t("Вращайте модель", "Drag to rotate")}
          </div>
          <button
            aria-label={t("Свет", "Power")}
            aria-pressed={d.power > 0}
            onClick={() => {
              if (d.power) previous.current = d.power;
              change({ power: d.power ? 0 : previous.current });
            }}
          >
            <Power />
          </button>
        </footer>
      </section>
      <aside>
        <div className="row">
          <h2>{t("Настроить", "Configure")}</h2>
          <button
            aria-label={t("Сбросить", "Reset")}
            onClick={() => {
              change(start);
              showRoom(null);
            }}
          >
            <RotateCcw size={18} />
          </button>
        </div>
        {room && (
          <div className="place">
            {(["x", "y", "zoom"] as const).map((key, i) => (
              <label key={key}>
                {
                  [
                    t("По горизонтали", "Horizontal"),
                    t("По вертикали", "Vertical"),
                    t("Масштаб", "Scale"),
                  ][i]
                }
                <input
                  type="range"
                  min={i === 2 ? 15 : 5}
                  max={i === 2 ? 100 : 95}
                  value={room[key]}
                  onChange={(e) =>
                    showRoom({ ...room, [key]: +e.target.value })
                  }
                />
              </label>
            ))}
            {t(
              "Фото останется в браузере. Скачайте эскиз, чтобы сохранить примерку. Ссылка откроет только светильник.",
              "Your photo stays in your browser. Export the image to keep it. The link only shares the light.",
            )}
          </div>
        )}
        <div className="row">
          {t("Отделка", "Finish")}
          <em>{finishes[d.finish]}</em>
        </div>
        <div className="swatches">
          {finishes.map((f, i) => (
            <button
              title={f}
              aria-label={f}
              key={f}
              aria-pressed={d.finish === i}
              onClick={() => change({ finish: i })}
            />
          ))}
        </div>
        <div>{t("Диаметр", "Diameter")}</div>
        <div className="sizes">
          {diameters.map((v, i) => (
            <button
              key={v}
              aria-pressed={d.size === i}
              onClick={() => change({ size: i })}
            >
              {v} {cm}
            </button>
          ))}
        </div>
        <label>
          <span className="row">
            {t("Температура света", "Light temperature")}
            <em>{2200 + d.warm * 23} K</em>
          </span>
          <input
            type="range"
            value={d.warm}
            onChange={(e) => change({ warm: +e.target.value })}
          />
        </label>
        <label>
          <span className="row">
            {t("Яркость", "Brightness")}
            <em>{d.power}%</em>
          </span>
          <input
            className="power"
            type="range"
            value={d.power}
            onChange={(e) => change({ power: +e.target.value })}
          />
        </label>
        <div className="total row">
          <small>{t("Стоимость", "Estimate")}</small>
          <strong aria-live="polite">{total}</strong>
        </div>
        <button className="save" onClick={save} disabled={busy}>
          <Link2 size={19} />
          {busy
            ? t("Загрузка…", "Loading…")
            : t("Сохранить и поделиться", "Save & share")}
        </button>
        {error && <p role="alert">{error}</p>}
      </aside>
      <dialog ref={dialog}>
        <div className="row">
          <h2>{t("Эскиз сохранён", "Design saved")}</h2>
          <button
            aria-label={t("Закрыть", "Close")}
            onClick={() => dialog.current?.close()}
          >
            <X />
          </button>
        </div>
        <p>
          {names[d.model]} · {finishes[d.finish]} · Ø {diameters[d.size]} {cm} ·{" "}
          {total}
        </p>
        <input
          aria-label={t("Ссылка", "Link")}
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
        />
        <button
          className="save"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(link);
              copy(true);
            } catch {
              dialog.current?.querySelector("input")?.select();
            }
          }}
        >
          {copied ? <Check /> : <Link2 />}
          {copied
            ? t("Скопировано", "Copied")
            : t("Скопировать ссылку", "Copy link")}
        </button>
      </dialog>
    </main>
  );
}
