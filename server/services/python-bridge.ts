/**
 * Python Bridge - Node.js ↔ Python Communication
 * 
 * This module handles spawning Python processes and communicating with them via JSON.
 */

import { spawn } from 'child_process';
import path from 'path';

export interface PythonRequest {
  service: string;
  method: string;
  params: Record<string, any>;
  credentials?: {
    accessKeyId: string;
    secretAccessKey: string;
    region: string;
  };
}

export interface PythonResponse {
  success: boolean;
  data?: any;
  error?: string;
}

/**
 * Call Python service with request
 */
export async function callPythonService(request: PythonRequest): Promise<PythonResponse> {
  return new Promise((resolve, reject) => {
    const pythonPath = path.join(__dirname, '../python');
    const scriptPath = path.join(pythonPath, `${request.service}.py`);
    
    const python = spawn('python3', [scriptPath], {
      cwd: pythonPath,
      env: { ...process.env },
    });

    let stdout = '';
    let stderr = '';

    python.stdout.on('data', (data) => {
      stdout += data.toString();
    });

    python.stderr.on('data', (data) => {
      stderr += data.toString();
    });

    python.on('close', (code) => {
      if (code !== 0) {
        console.error(`[PythonBridge] Process exited with code ${code}:`, stderr);
        reject(new Error(`Python process exited with code ${code}: ${stderr}`));
        return;
      }

      try {
        const response: PythonResponse = JSON.parse(stdout);
        resolve(response);
      } catch (error) {
        console.error(`[PythonBridge] Failed to parse response:`, stdout);
        reject(new Error(`Failed to parse Python response: ${stdout}`));
      }
    });

    python.on('error', (error) => {
      console.error(`[PythonBridge] Failed to spawn Python process:`, error);
      reject(new Error(`Failed to spawn Python process: ${error.message}`));
    });

    // Send request via stdin
    python.stdin.write(JSON.stringify(request));
    python.stdin.end();

    // Timeout of 60 seconds
    const timeout = setTimeout(() => {
      python.kill();
      reject(new Error('Python process timeout'));
    }, 60000);

    python.on('close', () => {
      clearTimeout(timeout);
    });
  });
}

/**
 * Call Bedrock Agent Service
 */
export async function callBedrockAgentService(
  method: string,
  params: Record<string, any>,
  credentials: { accessKeyId: string; secretAccessKey: string; region: string }
): Promise<PythonResponse> {
  return callPythonService({
    service: 'bedrock_agent_service',
    method,
    params,
    credentials,
  });
}

/**
 * Call Bedrock Runtime Service
 */
export async function callBedrockRuntimeService(
  method: string,
  params: Record<string, any>,
  credentials: { accessKeyId: string; secretAccessKey: string; region: string }
): Promise<PythonResponse> {
  return callPythonService({
    service: 'bedrock_runtime_service',
    method,
    params,
    credentials,
  });
}

/**
 * Call Knowledge Base Service
 */
export async function callKnowledgeBaseService(
  method: string,
  params: Record<string, any>,
  credentials: { accessKeyId: string; secretAccessKey: string; region: string }
): Promise<PythonResponse> {
  return callPythonService({
    service: 'knowledge_base_service',
    method,
    params,
    credentials,
  });
}
