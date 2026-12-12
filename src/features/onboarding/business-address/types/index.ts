export interface AddressPayload {
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  state: string;
  postalCode: string;
}

export interface BusinessAddress {
  onboardingReference: string;
  registeredAddress: AddressPayload | null;
  operatingAddress: AddressPayload | null;
  isOperatingAddressSame: boolean;
  completed: boolean;
}

export interface SaveBusinessAddressRequest {
  registeredAddress: AddressPayload;
  operatingAddress: AddressPayload | null;
  isOperatingAddressSame: boolean;
}
