package com.magicstory.manager.util;

import com.magicstory.manager.exception.BadRequestException;

public final class PhoneNumberUtil {

    private PhoneNumberUtil() {
    }

    public static String normalizeAzerbaijanWhatsapp(String rawValue) {
        if (rawValue == null || rawValue.isBlank()) {
            throw new BadRequestException("whatsappNumber is required");
        }

        String digits = rawValue.replaceAll("[^0-9]", "");

        if (digits.length() == 12 && digits.startsWith("994")) {
            return "+" + digits;
        }

        if (digits.length() == 10 && digits.startsWith("0")) {
            return "+994" + digits.substring(1);
        }

        if (digits.length() == 9) {
            return "+994" + digits;
        }

        throw new BadRequestException("Invalid whatsappNumber. Use +994xxxxxxxxx or local form");
    }
}
