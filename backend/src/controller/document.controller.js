import { getEmbeddings } from "../services/ai/embedding";
import { asyncHandler } from "../utils/asyncHandler";
import { extractTextFromPDF, splitTextIntoChunks } from "../utils/text.utils";

export const ingestDocument=asyncHandler(async(req,res)=>{
  const files=req.files
  
  const extractedTexts=await Promise.all(files.map(file=>extractTextFromPDF(file.buffer)))

/**
     * chunks = [
     * [chunk1, chunk2, chunk3, ........],
     * [chunk1, chunk2, chunk3, ........]
     * ]
     */


const chunks=await Promise.all(extractedTexts.map(text=>splitTextIntoChunks(text,750,150)))


   /**
     * chunks = [
     * [chunk1, chunk2, chunk3, ........],
     * [chunk1, chunk2, chunk3, ........]
     * ]
     */


   const embeddings=await Promise.all(chunks.map(chunkArray=>getEmbeddings(chunkArray)))

/**
     * embeddings = [
     * [
     *  [ chunk1 embedding (numbers)],
     *  [ chunk2 embedding (numbers)],
     *  [ chunk3 embedding (numbers)],
     *  .........
     * ],
     * [
     *  [ chunk1 embedding (numbers)],
     *  [ chunk2 embedding (numbers)],
     *  [ chunk3 embedding (numbers)],
     *  .........
     * ]
     * ]
     */
})