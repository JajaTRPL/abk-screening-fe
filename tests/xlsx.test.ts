import { deflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { excelSerialToIso, readXlsx, writeXlsx } from "../src/lib/xlsx";

/** Zip minimal dengan entri terkompresi deflate, seperti file buatan Excel. */
function zipDeflate(files: [string, string][]): ArrayBuffer {
  const enc = new TextEncoder();
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const [name, text] of files) {
    const nameB = Buffer.from(enc.encode(name));
    const raw = Buffer.from(enc.encode(text));
    const comp = deflateRawSync(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(8, 8);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameB.length, 26);
    const cd = Buffer.alloc(46);
    cd.writeUInt32LE(0x02014b50, 0);
    cd.writeUInt16LE(8, 10);
    cd.writeUInt32LE(comp.length, 20);
    cd.writeUInt32LE(raw.length, 24);
    cd.writeUInt16LE(nameB.length, 28);
    cd.writeUInt32LE(offset, 42);
    parts.push(local, nameB, comp);
    central.push(cd, nameB);
    offset += 30 + nameB.length + comp.length;
  }
  const cdBuf = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cdBuf.length, 12);
  end.writeUInt32LE(offset, 16);
  const all = Buffer.concat([...parts, cdBuf, end]);
  return all.buffer.slice(all.byteOffset, all.byteOffset + all.length);
}

describe("xlsx", () => {
  it("menulis lalu membaca kembali teks, termasuk NISN berawalan nol dan karakter khusus", async () => {
    const rows = [
      ["Nama Lengkap", "NISN"],
      ["Andi & Budi <A>", "0061234567"],
      ["Çitra", ""],
    ];
    const blob = writeXlsx(rows);
    expect(await readXlsx(await blob.arrayBuffer())).toEqual(rows.map((r) => (r[1] === "" ? [r[0], ""] : r)));
  });

  it("membaca shared strings, sel angka, dan sel yang dilewati dari file terkompresi", async () => {
    const buf = zipDeflate([
      ["xl/sharedStrings.xml", '<sst><si><t>Nama</t></si><si><r><t>Andi </t></r><r><t>Pratama</t></r></si></sst>'],
      [
        "xl/worksheets/sheet1.xml",
        '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="3"><c r="A3" t="s"><v>1</v></c><c r="C3"><v>43000</v></c></row></sheetData></worksheet>',
      ],
    ]);
    expect(await readXlsx(buf)).toEqual([["Nama"], [], ["Andi Pratama", "", "43000"]]);
  });

  it("mengubah nomor seri tanggal Excel ke ISO", () => {
    expect(excelSerialToIso(43831)).toBe("2020-01-01");
    expect(excelSerialToIso(42868)).toBe("2017-05-13");
  });

  it("menolak file yang bukan zip", async () => {
    await expect(readXlsx(new TextEncoder().encode("bukan excel").buffer as ArrayBuffer)).rejects.toThrow(/bukan Excel/);
  });
});
