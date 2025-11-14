"""AWS Configuration and Client Management"""
import boto3
from typing import Dict, Any

def get_bedrock_client(credentials: Dict[str, Any]):
    """Create Bedrock Agent client with credentials"""
    return boto3.client(
        'bedrock-agent',
        aws_access_key_id=credentials.get('accessKeyId'),
        aws_secret_access_key=credentials.get('secretAccessKey'),
        region_name=credentials.get('region', 'us-east-1')
    )

def get_bedrock_runtime_client(credentials: Dict[str, Any]):
    """Create Bedrock Agent Runtime client"""
    return boto3.client(
        'bedrock-agent-runtime',
        aws_access_key_id=credentials.get('accessKeyId'),
        aws_secret_access_key=credentials.get('secretAccessKey'),
        region_name=credentials.get('region', 'us-east-1')
    )

def get_s3_client(credentials: Dict[str, Any]):
    """Create S3 client for document uploads"""
    return boto3.client(
        's3',
        aws_access_key_id=credentials.get('accessKeyId'),
        aws_secret_access_key=credentials.get('secretAccessKey'),
        region_name=credentials.get('region', 'us-east-1')
    )
