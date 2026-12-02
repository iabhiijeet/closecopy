import { extractText, getDocumentProxy } from "unpdf";
import { getCloudinaryDownloadUrl } from "./cloudinary.js";


export type PdfExtractResult = {
    text: string;
    pages: string[];
    pageCount: number;
};


async function downloadPdf(url: string) {
    const response = await fetch(url);
    
    if (!response.ok) {
        throw new Error(`Failed to download PDF (${response.status})`);
    }

    return response.arrayBuffer();
}

export async function extractPdfFromBuffer(
    buffer: ArrayBuffer | Buffer,
): Promise<PdfExtractResult> {
    const arrayBuffer =
        buffer instanceof Buffer
            ? (buffer.buffer.slice(
                  buffer.byteOffset,
                  buffer.byteOffset + buffer.byteLength,
              ) as ArrayBuffer)
            : buffer;

    const pdf = await getDocumentProxy(new Uint8Array(arrayBuffer));
    const { totalPages, text } = await extractText(pdf, { mergePages: false });

    const pages = Array.isArray(text)
        ? text.map((page) => page.trim())
        : [String(text).trim()];

    const joined = pages.filter(Boolean).join("\n\n");

    if (!joined) {
        throw new Error("No text could be extracted from the PDF");
    }

    return {
        text: joined,
        pages,
        pageCount: totalPages,
    };
}


export async function extractPdfFromCloudinary(input: {
    fileUrl: string;
    publicId?: string;
    resourceType?: "raw" | "image";
}): Promise<PdfExtractResult> {
    if (input.publicId) {
        const downloadUrl = getCloudinaryDownloadUrl(
            input.publicId,
            input.resourceType ?? "raw",
        );

        if (downloadUrl) {
            let buffer: ArrayBuffer | undefined;

            try {
                buffer = await downloadPdf(downloadUrl);
            } catch (error) {
                // Fall back to the stored URL when the Admin API request fails.
                // Do not catch parsing errors here: a scanned or empty PDF
                // should surface its real extraction error, not a download
                // failure from the public URL.
                console.error(
                    "Failed to download PDF through the Cloudinary Admin API:",
                    error,
                );
            }

            if (buffer) {
                return extractPdfFromBuffer(buffer);
            }
        }
    }

    const buffer = await downloadPdf(input.fileUrl);
    return extractPdfFromBuffer(buffer);
}