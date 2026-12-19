
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from mangum import Mangum
from typing import Optional
from uuid import uuid4
from datetime import datetime, timezone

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

# Temporary storage for development
donations = {}

# Donation creation model
class DonationCreate(BaseModel):
    title: str = Field(min_length=2)
    category: str
    quantity: str
    location: str
    description: str
    donor: str

# Donation status update model
class StatusUpdate(BaseModel):
    status: str
    updated_by: str

# Home endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to HopeConnect API!",
        "status": "Running"
    }

# Health endpoint
@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "HopeConnect"
    }

# Create a donation
@app.post("/donations", status_code=201)
def create_donation(donation: DonationCreate):

    donation_id = str(uuid4())

    new_donation = {
        "id": donation_id,
        "title": donation.title,
        "category": donation.category,
        "quantity": donation.quantity,
        "location": donation.location,
        "description": donation.description,
        "donor": donation.donor,
        "status": "Available",
        "accepted_by": None,
        "volunteer": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }

    donations[donation_id] = new_donation

    return {
        "message": "Donation created successfully!",
        "donation": new_donation
    }

# Get all donations
@app.get("/donations")
def get_donations(status: Optional[str] = None):

    result = list(donations.values())

    if status:
        result = [
            donation for donation in result
            if donation["status"].lower() == status.lower()
        ]

    return {
        "total": len(result),
        "donations": result
    }

# Get one donation
@app.get("/donations/{donation_id}")
def get_donation(donation_id: str):

    if donation_id not in donations:
        raise HTTPException(
            status_code=404,
            detail="Donation not found"
        )

    return donations[donation_id]

# Update donation status
@app.patch("/donations/{donation_id}/status")
def update_donation_status(
    donation_id: str,
    update: StatusUpdate
):

    if donation_id not in donations:
        raise HTTPException(
            status_code=404,
            detail="Donation not found"
        )

    donation = donations[donation_id]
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

    if new_status == "Accepted":
        donation["accepted_by"] = update.updated_by

    elif new_status == "Picked Up":
        donation["volunteer"] = update.updated_by

    donation["status"] = new_status

    return {
        "message": "Donation status updated successfully!",
        "donation": donation
    }

# AWS Lambda handler
handler = Mangum(app)
