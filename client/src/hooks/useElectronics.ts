import { useCallback, useState } from 'react'
import { ASSET_STORAGE_KEY, loadAssets } from '../lib/electronics'
import type { Asset } from '../types/electronics'

export function useElectronics(onPersistenceError: (message: string) => void) {
  const [assets, setAssets] = useState<Asset[]>(loadAssets)

  const updateAssets = useCallback((nextAssets: Asset[]) => {
    try {
      localStorage.setItem(ASSET_STORAGE_KEY, JSON.stringify(nextAssets))
    } catch (error) {
      console.error('Gagal menyimpan aset ke penyimpanan lokal:', error)
      onPersistenceError('Data gagal disimpan. Ruang penyimpanan browser mungkin penuh.')
    }
    setAssets(nextAssets)
  }, [onPersistenceError])

  return { assets, updateAssets }
}
