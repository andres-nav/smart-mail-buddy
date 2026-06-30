# Smart Mail Buddy

**Email-native AI agents for automating administrative paperwork.**

A proof-of-concept and reference architecture that combines **email** with **AI agents** to
automate repetitive admin work — starting with filling PDF forms from a supporting document
such as an ID card. Accompanies the (work-in-progress) paper *"Email-native AI agents for
administrative task automation."*

## Idea

LLMs are great at text tasks, but administrative employees lack a low-friction way to use AI
agents. Email is the tool they already use most, so we make email the interface:

- the **email body** is the *prompt*,
- the **attachments** (blank form + ID) are the *retrieval context*,
- the agent **replies** with the filled form attached.

No new tool to learn — send an email, get the completed paperwork back. The PoC fills real
Spanish forms (e.g. *consulta de fondos*, *alta de autónomos*) from a national ID (DNI).

## Architecture

```
Email (AWS WorkMail flow rule → Lambda) → attachments to S3
   → OCR (image → text)        EasyOCR / AWS Rekognition / Tesseract
   → LLM (text → field JSON)   Groq (Llama 4/3.3, Qwen) or Bedrock (Claude 3.5)
   → Form filler (JSON → PDF)  PyMuPDF
   → reply email + benchmark
```

Each stage is pluggable (`AbstractOCR`, `AbstractLLM`, `AbstractDoc`). Infrastructure is AWS
CDK (TypeScript) in `lib/`: an S3 bucket, the processing Lambda, and a custom-resource
provider that creates the WorkMail org, user, and email-flow rule.

**Status (research PoC):** the Lambda ingests attachments to S3; form filling + evaluation
run offline in `lambda/main.py` (this produces the reported results) using pre-extracted OCR
text and a direct Groq call. Wiring OCR → LLM → fill *inside* the Lambda is the next step.

## Layout

```
lib/      AWS CDK infra (app.ts, stacks/, constructs/ incl. workmail-provider/)
lambda/   email_processor.py (WorkMail Lambda), main.py (offline PoC driver),
          ocr/, llm/, doc/, benchmark/, requirements*.txt
docs/     sample form + specimen DNI, optimalOutput.json (gold), results (*.xlsx, *_filled.pdf)
```

## Setup & usage

Prerequisites: Node 18+ with AWS CDK, Python 3.10+, a `GROQ_API_KEY`, and AWS credentials for
the cloud parts.

Local PoC:

```bash
echo "GROQ_API_KEY=your_key" > .env   # .env is git-ignored
make install                          # venv + lambda/requirements-dev.txt
make run                              # fills docs/consulta_de_fondos.pdf + updates benchmark
```

Deploy / build:

```bash
npm install
export AWS_ACCOUNT=... AWS_REGION=... WORKMAIL_USER_PASSWORD='<strong-password>'
npx cdk deploy        # or: npm run build   (type-check only)
```

Key env vars: `GROQ_API_KEY` (PoC LLM), `AWS_ACCOUNT`/`AWS_REGION` (deploy),
`WORKMAIL_USER_PASSWORD` (WorkMail user; if unset the user isn't created), `SKIP_PIP` (skip
the Lambda deps layer during `cdk synth`).

## Evaluation

`benchmark.py` scores the LLM-filled fields against `docs/optimalOutput.json` (correctly
filled / correctly blank / incorrect) and appends results to
`docs/benchmarkTemp<temp>.xlsx`, one row per model. Included results cover temperatures 0.0
and 0.6 across Llama 4 Maverick/Scout, Llama 3.3 70B, and Qwen-QwQ 32B.

## Notes

- **No secrets committed:** the WorkMail password comes from `WORKMAIL_USER_PASSWORD` (use
  Secrets Manager in production). Sample data is synthetic — `docs/dni.jpg` is a specimen and
  fields use placeholders like `test@example.com`.
- The WorkMail custom-resource provider uses broad IAM (`resources: ["*"]`); scope it down
  before non-experimental use.
- **No license file yet** — add one (e.g. MIT) before publishing.

## Future work

End-to-end OCR→LLM→fill in the Lambda; domain-specialized agents (medicine, law, education);
more document types (`.docx`, `.pptx`).
