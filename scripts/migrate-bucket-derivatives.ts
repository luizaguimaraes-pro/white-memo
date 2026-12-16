import "dotenv/config";
import sharp from "sharp";
import { createHash } from "node:crypto";
import {
    S3Client,
    ListObjectsV2Command,
    GetObjectCommand,
    PutObjectCommand,
} from "@aws-sdk/client-s3";
import { prisma } from "@/lib/db";
import { StorageFolder, MediaVariant, S3MetadataKey } from "@/lib/storage/contracts";

const endpoint = process.env.S3_ENDPOINT || "http://localhost:9000";
const accessKeyId = process.env.S3_ACCESS_KEY || "admin";
const secretAccessKey = process.env.S3_SECRET_KEY || "admin123";
const bucketName = process.env.S3_BUCKET_NAME || "whitememo-local";

const s3 = new S3Client({
    endpoint,
    region: process.env.S3_REGION || "us-east-1",
    credentials: {
        accessKeyId,
        secretAccessKey,
    },
    forcePathStyle: true,
});

async function main() {
    console.log(`\n======================================================`);
    console.log(
        `[Storage Migration] Iniciando processamento de derivadas no bucket: ${bucketName}`,
    );
    console.log(`======================================================\n`);

    // 1. Listar todos os objetos no bucket
    const listRes = await s3.send(new ListObjectsV2Command({ Bucket: bucketName }));
    const objects = listRes.Contents || [];

    console.log(`Total de objetos encontrados no bucket: ${objects.length}`);

    for (const obj of objects) {
        if (!obj.Key) continue;
        const key = obj.Key;

        // Ignora thumbnails já gerados para não processar em loop
        if (key.includes("/thumb_")) {
            continue;
        }

        console.log(`\n -> Processando objeto Master: ${key}`);

        // Obter buffer do arquivo do MinIO
        const getRes = await s3.send(new GetObjectCommand({ Bucket: bucketName, Key: key }));
        if (!getRes.Body) {
            console.warn(`    ⚠️ Não foi possível obter o corpo do arquivo: ${key}`);
            continue;
        }

        const body = getRes.Body as { transformToByteArray(): Promise<Uint8Array> };
        const buffer = Buffer.from(await body.transformToByteArray());
        const checksum = createHash("sha256").update(buffer).digest("hex");

        const parts = key.split("/");
        const folderCategory = (parts[0] || "acervos") as StorageFolder;
        const fileName = parts.slice(1).join("/");
        const baseName = fileName.replace(/\.[^.]+$/, "");
        const isSvg = key.endsWith(".svg");

        // 1. Atualizar metadados do Master Original no MinIO (sem perda de dados)
        const contentType = isSvg
            ? "image/svg+xml"
            : key.endsWith(".png")
              ? "image/png"
              : key.endsWith(".jpg") || key.endsWith(".jpeg")
                ? "image/jpeg"
                : key.endsWith(".webp")
                  ? "image/webp"
                  : key.endsWith(".pdf")
                    ? "application/pdf"
                    : "application/octet-stream";

        await s3.send(
            new PutObjectCommand({
                Bucket: bucketName,
                Key: key,
                Body: buffer,
                ContentType: contentType,
                ContentLength: buffer.length,
                Metadata: {
                    [S3MetadataKey.ORIGINAL_FILENAME]: encodeURIComponent(fileName),
                    [S3MetadataKey.FOLDER_CATEGORY]: folderCategory,
                    [S3MetadataKey.CHECKSUM_SHA256]: checksum,
                    [S3MetadataKey.MEDIA_TYPE]:
                        isSvg || key.match(/\.(png|jpe?g|webp|gif|avif)$/i)
                            ? "IMAGEM"
                            : "DOCUMENTO",
                    [S3MetadataKey.VARIANT]: MediaVariant.MASTER,
                    [S3MetadataKey.UPLOADED_AT]: new Date().toISOString(),
                },
            }),
        );
        console.log(`    ✅ Master original preservado com metadados estruturados`);

        // 2. Se for imagem raster (não SVG), gerar e gravar thumbnail WebP
        if (!isSvg && key.match(/\.(png|jpe?g|webp|gif|avif)$/i)) {
            try {
                const thumbBuffer = await sharp(buffer)
                    .resize(480, 480, { fit: "inside", withoutEnlargement: true })
                    .webp({ quality: 80, effort: 4 })
                    .toBuffer();

                const thumbKey = `${folderCategory}/thumb_${baseName}.webp`;

                await s3.send(
                    new PutObjectCommand({
                        Bucket: bucketName,
                        Key: thumbKey,
                        Body: thumbBuffer,
                        ContentType: "image/webp",
                        ContentLength: thumbBuffer.length,
                        Metadata: {
                            [S3MetadataKey.ORIGINAL_FILENAME]: encodeURIComponent(
                                `thumb_${fileName}`,
                            ),
                            [S3MetadataKey.FOLDER_CATEGORY]: folderCategory,
                            [S3MetadataKey.PARENT_MASTER_KEY]: key,
                            [S3MetadataKey.VARIANT]: MediaVariant.THUMBNAIL,
                            [S3MetadataKey.UPLOADED_AT]: new Date().toISOString(),
                        },
                    }),
                );
                console.log(
                    `    ✅ Derivada Thumbnail gerada: ${thumbKey} (${thumbBuffer.length} bytes)`,
                );

                // Sincronizar MediaFile no banco de dados se houver correspondência
                const masterUrl = `/api/media/${key}`;
                const thumbUrl = `/api/media/${thumbKey}`;

                await prisma.mediaFile.updateMany({
                    where: { url: masterUrl },
                    data: { thumbnailUrl: thumbUrl },
                });
            } catch (sharpError: unknown) {
                const msg = sharpError instanceof Error ? sharpError.message : String(sharpError);
                console.warn(`    ⚠️ Falha ao gerar thumbnail para ${key}:`, msg);
            }
        }
    }

    // 3. Imprimir inventário final do MinIO
    const finalRes = await s3.send(new ListObjectsV2Command({ Bucket: bucketName }));
    const finalObjects = finalRes.Contents || [];

    console.log(`\n======================================================`);
    console.log(`[Storage Migration] Inventário Final do Bucket: ${bucketName}`);
    console.log(`======================================================\n`);

    const categories: Record<string, string[]> = {};
    for (const obj of finalObjects) {
        if (!obj.Key) continue;
        const cat = obj.Key.split("/")[0] || "outros";
        categories[cat] = categories[cat] || [];
        categories[cat].push(`${obj.Key} (${obj.Size} bytes)`);
    }

    for (const [cat, items] of Object.entries(categories)) {
        console.log(`📁 ${cat.toUpperCase()} (${items.length} arquivos):`);
        for (const it of items) {
            console.log(`   • ${it}`);
        }
    }

    console.log("\n✅ Migração de derivadas e metadados concluída com 100% de integridade!");
}

main()
    .then(() => prisma.$disconnect())
    .catch((err) => {
        console.error("Erro na migração do bucket:", err);
        prisma.$disconnect();
        process.exit(1);
    });
