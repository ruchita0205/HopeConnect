
import os
import boto3

from botocore.exceptions import ClientError
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from mangum import Mangum
from typing import Optional
from uuid import uuid4
from datetime import datetime, timezone


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

app = FastAPI(
    title="HopeConnect API",
    description="Donation management backend",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


# --------------------------------------------------
# AWS DYNAMODB CONNECTION
# --------------------------------------------------

AWS_REGION = os.getenv("AWS_DEFAULT_REGION", "us-east-1")
TABLE_NAME = "HopeConnectDonations"

dynamodb = boto3.resource(
    "dynamodb",
    region_name=AWS_REGION
)

donations_table = dynamodb.Table(TABLE_NAME)


# --------------------------------------------------
# DATA MODELS
# --------------------------------------------------

class DonationCreate(BaseModel):
    title: str = Field(min_length=2)
    category: str
    quantity: str
    location: str
    description: str
    donor: str


class StatusUpdate(BaseModel):
    status: str
    updated_by: str


# --------------------------------------------------
# HELPER FUNCTION
# --------------------------------------------------

def format_donation(item):
    """Keep the existing React frontend compatible."""
    item["id"] = item["donation_id"]
    return item


# --------------------------------------------------
# HOME ENDPOINT
# --------------------------------------------------

@app.get("/")
def home():
    return {
        "message": "Welcome to HopeConnect API!",
        "status": "Running"
    }


# --------------------------------------------------
# HEALTH ENDPOINT
# --------------------------------------------------

@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "HopeConnect"
    }


# --------------------------------------------------
# CREATE DONATION
# --------------------------------------------------

@app.post("/donations", status_code=201)
def create_donation(donation: DonationCreate):

    donation_id = str(uuid4())

    new_donation = {
        "donation_id": donation_id,
        "title": donation.title,
        "category": donation.category,
        "quantity": donation.quantity,
        "location": donation.location,
        "description": donation.description,
        "donor": donation.donor,
        "status": "Available",
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    try:
        donations_table.put_item(
            Item=new_donation,
            ConditionExpression="attribute_not_exists(donation_id)"
        )

        return {
            "message": "Donation created successfully!",
            "donation": format_donation(new_donation)
        }

    except ClientError as e:
        raise HTTPException(
            status_code=500,
            detail="Could not save donation to DynamoDB: " + str(e)
        )


# --------------------------------------------------
# GET ALL DONATIONS
# --------------------------------------------------

@app.get("/donations")
def get_donations(status: Optional[str] = None):

    try:
        response = donations_table.scan()
        result = response.get("Items", [])

        while "LastEvaluatedKey" in response:
            response = donations_table.scan(
                ExclusiveStartKey=response["LastEvaluatedKey"]
            )
            result.extend(response.get("Items", []))

        if status:
            result = [
                donation for donation in result
                if donation.get("status", "").lower() == status.lower()
            ]

        result = [format_donation(item) for item in result]

        return {
            "total": len(result),
            "donations": result
        }

    except ClientError as e:
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve donations: " + str(e)
        )


# --------------------------------------------------
# GET ONE DONATION
# --------------------------------------------------

@app.get("/donations/{donation_id}")
def get_donation(donation_id: str):

    try:
        response = donations_table.get_item(
            Key={"donation_id": donation_id}
        )

        donation = response.get("Item")

        if not donation:
            raise HTTPException(
                status_code=404,
                detail="Donation not found"
            )

        return format_donation(donation)

    except ClientError as e:
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve donation: " + str(e)
        )


# --------------------------------------------------
# UPDATE DONATION STATUS
# --------------------------------------------------

@app.patch("/donations/{donation_id}/status")
def update_donation_status(
    donation_id: str,
    update: StatusUpdate
):

    try:
        response = donations_table.get_item(
            Key={"donation_id": donation_id}
        )

        donation = response.get("Item")

        if not donation:
            raise HTTPException(
                status_code=404,
                detail="Donation not found"
            )

        current_status = donation["status"]
        new_status = update.status.strip().title()

        allowed_transitions = {
            "Available": "Accepted",
            "Accepted": "Picked Up",
            "Picked Up": "Delivered"
        }

        if allowed_transitions.get(current_status) != new_status:
            raise HTTPException(
                status_code=400,
                detail=f"Cannot change status from {current_status} to {new_status}"
            )

        update_expression = "SET #status = :new_status"
        expression_names = {"#status": "status"}
        expression_values = {":new_status": new_status}

        if new_status == "Accepted":
            update_expression += ", accepted_by = :updated_by"
            expression_values[":updated_by"] = update.updated_by

        elif new_status == "Picked Up":
            update_expression += ", volunteer = :updated_by"
            expression_values[":updated_by"] = update.updated_by

        # Corrected DynamoDB update operation
        donations_table.update_item(
            Key={"donation_id": donation_id},
            UpdateExpression=update_expression,
            ExpressionAttributeNames=expression_names,
            ExpressionAttributeValues={
                **expression_values,
                ":current_status": current_status
            },
            ConditionExpression="#status = :current_status"
        )

        response = donations_table.get_item(
            Key={"donation_id": donation_id}
        )

        updated_donation = format_donation(response["Item"])

        return {
            "message": "Donation status updated successfully!",
            "donation": updated_donation
        }

    except ClientError as e:
        if e.response.get("Error", {}).get("Code") == "ConditionalCheckFailedException":
            raise HTTPException(
                status_code=409,
                detail="Donation status changed. Please refresh and try again."
            )

        raise HTTPException(
            status_code=500,
            detail="Could not update donation: " + str(e)
        )


# --------------------------------------------------
# TEST DYNAMODB CONNECTION
# --------------------------------------------------

@app.get("/test-dynamodb")
def test_dynamodb():

    try:
        response = donations_table.table_status

        return {
            "message": "DynamoDB connected successfully!",
            "table": TABLE_NAME,
            "status": response
        }

    except ClientError as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )


# --------------------------------------------------
# AWS LAMBDA HANDLER
# --------------------------------------------------

handler = Mangum(app)
