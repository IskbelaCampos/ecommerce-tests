
import { Counter, Trend, Rate } from 'k6/metrics';

export const totalRequests = new Counter('total_requests');

export const responseTime = new Trend('custom_response_time');

export const successfulRequests = new Rate('successful_requests');
