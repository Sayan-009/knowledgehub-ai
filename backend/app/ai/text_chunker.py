import re


def chunk_text(text: str, chunk_size: int = 1200, overlap: int = 250) -> list[dict]:
    """Split text into overlapping chunks with sentence-aware boundaries."""
    if not text:
        return []

    sentences = _split_into_sentences(text)

    chunks = []
    current_chunk = []
    current_length = 0
    chunk_index = 0
    start_char = 0

    for sentence in sentences:
        sentence_length = len(sentence)

        if current_length + sentence_length > chunk_size and current_chunk:
            chunk_text_str = " ".join(current_chunk)
            end_char = start_char + len(chunk_text_str)

            chunks.append({
                "text": chunk_text_str,
                "chunk_index": chunk_index,
                "start_char": start_char,
                "end_char": end_char,
            })
            chunk_index += 1

            # Calculate overlap
            overlap_sentences = []
            overlap_length = 0
            for s in reversed(current_chunk):
                if overlap_length + len(s) <= overlap:
                    overlap_sentences.insert(0, s)
                    overlap_length += len(s) + 1
                else:
                    break

            if overlap_sentences:
                start_char = end_char - overlap_length
                current_chunk = overlap_sentences
                current_length = overlap_length
            else:
                start_char = end_char
                current_chunk = []
                current_length = 0

        current_chunk.append(sentence)
        current_length += sentence_length + 1

    # Last chunk
    if current_chunk:
        chunk_text_str = " ".join(current_chunk)
        end_char = start_char + len(chunk_text_str)
        chunks.append({
            "text": chunk_text_str,
            "chunk_index": chunk_index,
            "start_char": start_char,
            "end_char": end_char,
        })

    return chunks


def _split_into_sentences(text: str) -> list[str]:
    """Split text into sentences using regex."""
    sentences = re.split(r"(?<=[.!?])\s+", text)
    sentences = [s.strip() for s in sentences if s.strip()]
    return sentences
