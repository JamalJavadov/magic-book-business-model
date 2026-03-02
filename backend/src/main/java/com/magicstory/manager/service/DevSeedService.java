package com.magicstory.manager.service;

public interface DevSeedService {
    String seed(int customersCount, int productsCount, boolean clearExisting);
}
